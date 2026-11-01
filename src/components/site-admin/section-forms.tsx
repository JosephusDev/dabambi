"use client";

/**
 * Formulários das secções do site. Cada secção é guardada à parte e publicada logo
 * (a Server Action valida com o mesmo schema Zod e limpa a cache das páginas públicas).
 */
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useTransition } from "react";
import { type FieldValues, type Path, useFieldArray, useForm, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import { FormCheckbox, FormInput, FormTextarea } from "@/components/forms/form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import type { ConteudoSite, SecaoSite } from "@/lib/validations/site-content";
import { guardarSecaoSiteAction } from "@/server/actions/site";
import { FormImagem, FormLista, type ImagemBiblioteca } from "./fields";

/** Retira as linhas vazias das listas de textos (as caixas "um item por linha"). */
function limparListas<T>(valor: T): T {
  if (Array.isArray(valor)) {
    if (valor.every((x) => typeof x === "string")) {
      return valor.map((x: string) => x.trim()).filter(Boolean) as T;
    }
    return valor.map(limparListas) as T;
  }
  if (valor && typeof valor === "object") {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, limparListas(v)])) as T;
  }
  return valor;
}

/** "valor.telefones.1" → "telefones" (o erro de um item de lista vai para a caixa da lista). */
function campoDoErro(caminho: string): string {
  const partes = caminho.replace(/^valor\.?/, "").split(".");
  while (partes.length > 1 && /^\d+$/.test(partes.at(-1)!)) partes.pop();
  return partes.join(".");
}

function useGuardarSecao<T extends FieldValues>(secao: SecaoSite, form: UseFormReturn<T>) {
  const [pending, startTransition] = useTransition();
  const onSubmit = form.handleSubmit((dados) =>
    startTransition(async () => {
      const valor = limparListas(dados);
      const r = await guardarSecaoSiteAction({ secao, valor });
      if (r.ok) {
        toast.success(r.message ?? "Guardado.");
        form.reset(valor);
      } else {
        for (const [caminho, msgs] of Object.entries(r.fieldErrors ?? {})) {
          form.setError(campoDoErro(caminho) as Path<T>, { message: msgs[0] });
        }
        toast.error(r.error);
      }
    }),
  );
  return { pending, onSubmit };
}

function Rodape({ pending, alterado, verEm }: { pending: boolean; alterado: boolean; verEm: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t pt-5">
      <Button type="submit" disabled={pending || !alterado}>
        {pending ? <Spinner aria-hidden /> : null} Publicar alterações
      </Button>
      <Button variant="ghost" asChild>
        <Link href={verEm} target="_blank">
          Ver no site <ExternalLink aria-hidden />
          <span className="sr-only">(abre numa nova janela)</span>
        </Link>
      </Button>
      {alterado ? <span className="text-sm text-muted-foreground">Há alterações por publicar.</span> : null}
    </div>
  );
}

function Bloco({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-base">{titulo}</h2>
        </CardTitle>
        {descricao ? <CardDescription>{descricao}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </Card>
  );
}

// ───────────────────────── Página inicial ─────────────────────────

export function InicioForm({ valores, imagens }: { valores: ConteudoSite["inicio"]; imagens: ImagemBiblioteca[] }) {
  const form = useForm<ConteudoSite["inicio"]>({ defaultValues: valores });
  const { pending, onSubmit } = useGuardarSecao("inicio", form);
  const areas = useFieldArray({ control: form.control, name: "areas" });
  const c = form.control;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Página inicial" className="space-y-6">
      <Bloco titulo="Banner do topo" descricao="A primeira coisa que os visitantes vêem.">
        <FormInput control={c} name="etiqueta" label="Etiqueta (acima do título)" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput control={c} name="tituloAntes" label="Título — início" description="Ex.: A sua empresa" />
          <FormInput
            control={c}
            name="tituloDestaque"
            label="Palavra em destaque (azul)"
            description="Ex.: organizada"
          />
          <FormInput
            control={c}
            name="tituloDepois"
            label="Título — continuação"
            description="Ex.: , legal e pronta para"
          />
          <FormInput control={c} name="tituloSublinhado" label="Palavra sublinhada" description="Ex.: crescer" />
        </div>
        <FormTextarea control={c} name="subtitulo" label="Texto de apresentação" rows={3} />
        <FormLista control={c} name="confianca" label="Selos de confiança (até 4)" rows={3} />
        <FormImagem
          control={c}
          name="imagemBanner"
          label="Imagem do banner"
          description="Aparece ao lado do título. Recomendado: horizontal (3:2), pelo menos 1200 px de largura."
          imagens={imagens}
          origem="/images/folheto-servicos.jpg"
        />
        <FormImagem
          control={c}
          name="fundoBanner"
          label="Papel de fundo do banner"
          description="Opcional. Fica por trás do texto, escurecido para manter a leitura. Recomendado: 1920 px de largura."
          imagens={imagens}
          origem={null}
        />
      </Bloco>

      <Bloco titulo="O que fazemos" descricao="Áreas de actuação (até 6), cada uma com a sua lista de serviços.">
        <FormInput control={c} name="areasTitulo" label="Título da secção" />
        <ul className="space-y-4">
          {areas.fields.map((area, i) => (
            <li key={area.id} className="space-y-4 rounded-xl border p-4">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <FormInput control={c} name={`areas.${i}.titulo`} label={`Área ${i + 1} — título`} />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={areas.fields.length <= 1}
                  onClick={() => areas.remove(i)}
                  aria-label={`Remover a área ${i + 1}`}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <FormLista control={c} name={`areas.${i}.itens`} label="Serviços desta área" rows={4} />
            </li>
          ))}
        </ul>
        {areas.fields.length < 6 ? (
          <div>
            <Button type="button" variant="outline" onClick={() => areas.append({ titulo: "", itens: [] })}>
              <Plus aria-hidden /> Adicionar área
            </Button>
          </div>
        ) : null}
      </Bloco>

      <Bloco titulo="Como funciona">
        <FormInput control={c} name="passosTitulo" label="Título da secção" />
      </Bloco>

      <Rodape pending={pending} alterado={form.formState.isDirty} verEm="/" />
    </form>
  );
}

// ───────────────────────── Sobre ─────────────────────────

export function SobreForm({ valores, imagens }: { valores: ConteudoSite["sobre"]; imagens: ImagemBiblioteca[] }) {
  const form = useForm<ConteudoSite["sobre"]>({ defaultValues: valores });
  const { pending, onSubmit } = useGuardarSecao("sobre", form);
  const valoresArr = useFieldArray({ control: form.control, name: "valores" });
  const c = form.control;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Sobre nós" className="space-y-6">
      <Bloco titulo="Apresentação">
        <FormInput control={c} name="titulo" label="Título" />
        <FormTextarea control={c} name="descricao" label="Descrição" rows={2} />
        <FormTextarea control={c} name="missao" label="Missão" rows={3} />
        <FormTextarea control={c} name="visao" label="Visão" rows={3} />
        <FormLista control={c} name="destaques" label="Destaques (até 6)" rows={4} />
        <FormImagem
          control={c}
          name="imagem"
          label="Imagem da página"
          imagens={imagens}
          origem="/images/folheto-servicos.jpg"
        />
      </Bloco>

      <Bloco titulo="Valores" descricao="Até 6 valores.">
        <ul className="space-y-4">
          {valoresArr.fields.map((v, i) => (
            <li key={v.id} className="space-y-4 rounded-xl border p-4">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <FormInput control={c} name={`valores.${i}.titulo`} label={`Valor ${i + 1}`} />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={valoresArr.fields.length <= 1}
                  onClick={() => valoresArr.remove(i)}
                  aria-label={`Remover o valor ${i + 1}`}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <FormTextarea control={c} name={`valores.${i}.texto`} label="Descrição" rows={2} />
            </li>
          ))}
        </ul>
        {valoresArr.fields.length < 6 ? (
          <div>
            <Button type="button" variant="outline" onClick={() => valoresArr.append({ titulo: "", texto: "" })}>
              <Plus aria-hidden /> Adicionar valor
            </Button>
          </div>
        ) : null}
      </Bloco>

      <Rodape pending={pending} alterado={form.formState.isDirty} verEm="/sobre" />
    </form>
  );
}

// ───────────────────────── Contactos e empresa ─────────────────────────

export function ContactosForm({ valores }: { valores: ConteudoSite["contactos"] }) {
  const form = useForm<ConteudoSite["contactos"]>({ defaultValues: valores });
  const { pending, onSubmit } = useGuardarSecao("contactos", form);
  const c = form.control;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Contactos e empresa" className="space-y-6">
      <Bloco
        titulo="Contactos"
        descricao="Usados no cabeçalho, no rodapé, na página Contactos, nas propostas e nos relatórios em PDF."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <FormLista control={c} name="telefones" label="Telefones (até 4)" rows={3} />
          <div className="space-y-5">
            <FormInput control={c} name="whatsapp" label="WhatsApp" type="tel" description="Ex.: +244 929 906 658" />
            <FormInput control={c} name="email" label="E-mail" type="email" />
          </div>
        </div>
        <FormInput control={c} name="morada" label="Morada" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput control={c} name="referencia" label="Ponto de referência" />
          <FormInput control={c} name="horario" label="Horário" />
        </div>
        <FormInput
          control={c}
          name="mapaUrl"
          label="Ligação para o mapa"
          type="url"
          description="Endereço do Google Maps (opcional)."
        />
      </Bloco>
      <Bloco titulo="Empresa">
        <FormInput control={c} name="nif" label="NIF" />
      </Bloco>
      <Rodape pending={pending} alterado={form.formState.isDirty} verEm="/contactos" />
    </form>
  );
}

// ───────────────────────── Academia ─────────────────────────

export function AcademiaForm({ valores, imagens }: { valores: ConteudoSite["academia"]; imagens: ImagemBiblioteca[] }) {
  const form = useForm<ConteudoSite["academia"]>({
    defaultValues: { ...valores, imagens: [valores.imagens[0] ?? null, valores.imagens[1] ?? null] },
  });
  const { pending, onSubmit } = useGuardarSecao("academia", form);
  const c = form.control;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Academia" className="space-y-6">
      <Bloco titulo="Secção da academia" descricao="Bloco azul-escuro da página inicial.">
        <FormCheckbox control={c} name="visivel" label="Mostrar a academia na página inicial" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput control={c} name="nome" label="Nome" />
          <FormInput control={c} name="titulo" label="Título" />
        </div>
        <FormTextarea control={c} name="descricao" label="Descrição" rows={2} />
      </Bloco>
      <Bloco titulo="Curso em destaque">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput control={c} name="curso" label="Curso" />
          <FormInput control={c} name="cursoSubtitulo" label="Subtítulo" />
          <FormInput control={c} name="etiquetaCurso" label="Etiqueta" description="Ex.: Inscrições abertas" />
          <FormInput control={c} name="duracao" label="Duração" />
          <FormInput control={c} name="preco" label="Preço (Kz)" inputMode="decimal" description="Ex.: 50000" />
        </div>
        <FormLista control={c} name="beneficios" label="Benefícios (até 6)" rows={3} />
      </Bloco>
      <Bloco titulo="Contactos da academia" descricao="Se o WhatsApp ficar vazio, usa-se o da empresa.">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormLista control={c} name="telefones" label="Telefones (até 3)" rows={2} />
          <div className="space-y-5">
            <FormInput control={c} name="whatsapp" label="WhatsApp" type="tel" />
            <FormInput control={c} name="email" label="E-mail" type="email" />
          </div>
        </div>
      </Bloco>
      <Bloco titulo="Cartazes">
        <FormImagem
          control={c}
          name="imagens.0"
          label="Cartaz 1"
          imagens={imagens}
          origem="/images/curso-contabilidade-senior.jpg"
        />
        <FormImagem
          control={c}
          name="imagens.1"
          label="Cartaz 2"
          imagens={imagens}
          origem="/images/academia-cursos.jpg"
        />
      </Bloco>
      <Rodape pending={pending} alterado={form.formState.isDirty} verEm="/#academia" />
    </form>
  );
}

// ───────────────────────── Software ─────────────────────────

export function SoftwareForm({ valores }: { valores: ConteudoSite["software"] }) {
  const form = useForm<ConteudoSite["software"]>({ defaultValues: valores });
  const { pending, onSubmit } = useGuardarSecao("software", form);
  const c = form.control;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Software" className="space-y-6">
      <Bloco titulo="Faixa de software" descricao="Faixa abaixo do banner da página inicial.">
        <FormCheckbox control={c} name="visivel" label="Mostrar a faixa de software" />
        <FormInput control={c} name="titulo" label="Título" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormLista control={c} name="marcas" label="Marcas (até 6)" rows={3} />
          <FormLista control={c} name="solucoes" label="Soluções (até 16)" rows={6} />
        </div>
      </Bloco>
      <Rodape pending={pending} alterado={form.formState.isDirty} verEm="/" />
    </form>
  );
}

// ───────────────────────── Aparência ─────────────────────────

export function AparenciaForm({
  valores,
  imagens,
}: {
  valores: ConteudoSite["aparencia"];
  imagens: ImagemBiblioteca[];
}) {
  const form = useForm<ConteudoSite["aparencia"]>({ defaultValues: valores });
  const { pending, onSubmit } = useGuardarSecao("aparencia", form);

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Aparência" className="space-y-6">
      <Bloco titulo="Papel de fundo das páginas">
        <FormImagem
          control={form.control}
          name="fundoCabecalhos"
          label="Fundo dos cabeçalhos"
          description="Aparece no topo das páginas Sobre, Serviços, Equipa, Contactos e Privacidade, escurecido para manter a leitura. Sem imagem, usa-se o padrão de pontos."
          imagens={imagens}
          origem={null}
        />
      </Bloco>
      <Rodape pending={pending} alterado={form.formState.isDirty} verEm="/sobre" />
    </form>
  );
}
