/**
 * Gestão do site: conteúdo por secção (com valores de origem e protecção contra dados inválidos),
 * biblioteca de imagens (conversão para WebP, rejeição de ficheiros que não são imagens,
 * protecção de imagens em uso) e perfil público dos consultores.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import sharp from "sharp";
import { CONTEUDO_PADRAO, conteudoSiteSchema, telHref, whatsappHref } from "@/lib/validations/site-content";
import { siteSettings } from "@/server/db/schema";
import { listPublicTeam, listTeam } from "@/server/services/catalog";
import { isBusinessError } from "@/server/services/errors";
import {
  apagarImagem,
  atualizarPerfilPublico,
  guardarImagem,
  guardarSecaoSite,
  lerConteudoSite,
  listarImagens,
  obterImagem,
} from "@/server/services/site-content";
import { createSchedulingFixture, db, resetDb } from "../helpers/db";

const erroDe = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  );

async function jpeg(largura: number, altura: number) {
  return sharp({ create: { width: largura, height: altura, channels: 3, background: "#0737B2" } })
    .jpeg()
    .toBuffer();
}

beforeEach(resetDb);

describe("conteúdo do site", () => {
  test("o conteúdo de origem é válido e é o que se lê enquanto nada for editado", async () => {
    expect(conteudoSiteSchema.safeParse(CONTEUDO_PADRAO).success).toBe(true);
    expect(await lerConteudoSite(db)).toEqual(CONTEUDO_PADRAO);
  });

  test("guardar uma secção altera só essa secção", async () => {
    const contactos = { ...CONTEUDO_PADRAO.contactos, email: "geral@dabambi.ao", telefones: ["+244 900 000 000"] };
    await guardarSecaoSite(db, "contactos", contactos);
    await guardarSecaoSite(db, "contactos", { ...contactos, horario: "Seg–Sáb" }); // actualiza (upsert)

    const c = await lerConteudoSite(db);
    expect(c.contactos.email).toBe("geral@dabambi.ao");
    expect(c.contactos.horario).toBe("Seg–Sáb");
    expect(c.inicio).toEqual(CONTEUDO_PADRAO.inicio);
  });

  test("dados inválidos na BD não partem o site: usa-se o conteúdo de origem", async () => {
    await db.insert(siteSettings).values({ chave: "contactos", valor: { email: "isto-nao-e-email" } });
    expect((await lerConteudoSite(db)).contactos).toEqual(CONTEUDO_PADRAO.contactos);
  });

  test("campos em falta num registo antigo vêm do conteúdo de origem", async () => {
    await db.insert(siteSettings).values({ chave: "software", valor: { titulo: "Software certificado" } });
    const s = (await lerConteudoSite(db)).software;
    expect(s.titulo).toBe("Software certificado");
    expect(s.marcas).toEqual(CONTEUDO_PADRAO.software.marcas);
  });

  test("ligações de telefone e WhatsApp", () => {
    expect(telHref("+244 929 906 658")).toBe("tel:+244929906658");
    expect(telHref("945 608 638")).toBe("tel:+244945608638");
    expect(whatsappHref("+244 929 906 658")).toBe("https://wa.me/244929906658");
    expect(whatsappHref("945 608 638")).toBe("https://wa.me/244945608638");
  });
});

describe("biblioteca de imagens", () => {
  test("converte para WebP e reduz para no máximo 1920 px", async () => {
    const img = await guardarImagem(db, { nome: "banner.jpg", bytes: await jpeg(3000, 1500) });
    expect(img.nome).toBe("banner");
    expect(img.largura).toBe(1920);
    expect(img.altura).toBe(960);

    const guardada = await obterImagem(db, img.id);
    expect(guardada?.mime).toBe("image/webp");
    expect((await sharp(guardada!.dados).metadata()).format).toBe("webp");
    expect((await listarImagens(db)).map((i) => i.id)).toEqual([img.id]);
  });

  test("não aumenta imagens pequenas", async () => {
    const img = await guardarImagem(db, { nome: "foto.png", bytes: await jpeg(400, 400) });
    expect([img.largura, img.altura]).toEqual([400, 400]);
  });

  test("rejeita ficheiros que não são imagens (o tipo real é verificado, não a extensão)", async () => {
    const e = await erroDe(guardarImagem(db, { nome: "falso.jpg", bytes: Buffer.from("<script>alert(1)</script>") }));
    expect(isBusinessError(e)).toBe(true);
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
    expect(isBusinessError(await erroDe(guardarImagem(db, { nome: "x.png", bytes: svg })))).toBe(true);
  });

  test("não deixa apagar uma imagem em uso no site; depois de trocada, apaga", async () => {
    const img = await guardarImagem(db, { nome: "fundo.jpg", bytes: await jpeg(800, 400) });
    await guardarSecaoSite(db, "aparencia", { fundoCabecalhos: img.id });

    const e = await erroDe(apagarImagem(db, img.id));
    expect(isBusinessError(e)).toBe(true);

    await guardarSecaoSite(db, "aparencia", { fundoCabecalhos: null });
    await apagarImagem(db, img.id);
    expect(await obterImagem(db, img.id)).toBeNull();
  });
});

describe("equipa no site", () => {
  test("esconder um consultor tira-o da página Equipa mas não das marcações/mensagens", async () => {
    const fx = await createSchedulingFixture();
    const foto = await guardarImagem(db, { nome: "retrato.jpg", bytes: await jpeg(600, 600) });

    await atualizarPerfilPublico(db, fx.consultantId, {
      especialidade: "Fiscalidade",
      bio: "Dez anos de experiência.",
      fotoId: foto.id,
      mostrarNoSite: true,
      ordem: 1,
    });
    const [publico] = await listPublicTeam(db);
    expect(publico).toMatchObject({ especialidade: "Fiscalidade", fotoId: foto.id });

    // A fotografia em uso também está protegida.
    expect(isBusinessError(await erroDe(apagarImagem(db, foto.id)))).toBe(true);

    await atualizarPerfilPublico(db, fx.consultantId, {
      especialidade: "Fiscalidade",
      bio: "",
      fotoId: null,
      mostrarNoSite: false,
      ordem: 1,
    });
    expect(await listPublicTeam(db)).toHaveLength(0);
    expect(await listTeam(db)).toHaveLength(1);
  });
});
