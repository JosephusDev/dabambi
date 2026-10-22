/**
 * RF02/RF01: schemas partilhados entre o browser e o servidor.
 */
import { describe, expect, test } from "bun:test";
import { normalizePhone } from "@/lib/validations/common";
import { registoClienteFormSchema, registoClienteSchema } from "@/lib/validations/auth";
import { contactoSchema } from "@/lib/validations/contact";

const valido = {
  tipo: "particular" as const,
  nome: "Ana Paula Ngunga",
  email: "ana@exemplo.test",
  telefone: "923 456 789",
  palavraPasse: "Segura2026",
  consentimento: true,
};

describe("registo de cliente", () => {
  test("aceita um registo válido", () => {
    expect(registoClienteSchema.safeParse(valido).success).toBe(true);
  });

  test("exige consentimento (Lei n.º 22/11)", () => {
    const r = registoClienteSchema.safeParse({ ...valido, consentimento: false });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["consentimento"]);
  });

  test("empresa exige nome da empresa e NIF", () => {
    const r = registoClienteSchema.safeParse({ ...valido, tipo: "empresa" });
    expect(r.success).toBe(false);
    const campos = r.error?.issues.map((i) => i.path[0]);
    expect(campos).toContain("nomeEmpresa");
    expect(campos).toContain("nif");
  });

  test("palavra-passe precisa de letras e algarismos", () => {
    expect(registoClienteSchema.safeParse({ ...valido, palavraPasse: "apenasletras" }).success).toBe(false);
    expect(registoClienteSchema.safeParse({ ...valido, palavraPasse: "12345678" }).success).toBe(false);
  });

  test("telefone angolano", () => {
    expect(registoClienteSchema.safeParse({ ...valido, telefone: "+244923456789" }).success).toBe(true);
    expect(registoClienteSchema.safeParse({ ...valido, telefone: "223456789" }).success).toBe(false);
    expect(normalizePhone("923 456 789")).toBe("+244923456789");
    expect(normalizePhone("+244 923 456 789")).toBe("+244923456789");
  });

  test("o formulário exige a confirmação igual", () => {
    const r = registoClienteFormSchema.safeParse({ ...valido, confirmarPalavraPasse: "Outra2026" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.some((i) => i.path[0] === "confirmarPalavraPasse")).toBe(true);
  });
});

describe("formulário de contacto", () => {
  const base = { nome: "Lourenço", email: "l@exemplo.test", mensagem: "Quero saber o preço.", consentimento: true };

  test("aceita sem telefone", () => {
    expect(contactoSchema.safeParse({ ...base, telefone: "" }).success).toBe(true);
  });

  test("rejeita mensagem curta e honeypot preenchido", () => {
    expect(contactoSchema.safeParse({ ...base, mensagem: "olá" }).success).toBe(false);
    expect(contactoSchema.safeParse({ ...base, website: "http://spam" }).success).toBe(false);
  });
});
