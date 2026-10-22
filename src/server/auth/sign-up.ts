/**
 * Regras do registo público de clientes (usadas pelos hooks do Better Auth).
 */
import { eq } from "drizzle-orm";
import { registoClienteSchema } from "@/lib/validations/auth";
import { db } from "@/server/db/client";
import { clients } from "@/server/db/schema";

type SignUpBody = Record<string, unknown> | undefined;

/** Converte o corpo do pedido do Better Auth para o formato do schema do formulário. */
function toRegisto(body: SignUpBody) {
  return {
    tipo: body?.tipo,
    nome: body?.name,
    nomeEmpresa: body?.nomeEmpresa || undefined,
    nif: body?.nif || undefined,
    email: body?.email,
    telefone: body?.phone,
    palavraPasse: body?.password,
    consentimento: body?.consentimento,
  };
}

/** Devolve uma mensagem de erro em português, ou `null` se o registo for válido. */
export async function validateSignUpBody(body: SignUpBody): Promise<string | null> {
  const parsed = registoClienteSchema.safeParse(toRegisto(body));
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Dados de registo inválidos.";

  if (parsed.data.nif) {
    const existente = await db.query.clients.findFirst({
      columns: { id: true },
      where: eq(clients.nif, parsed.data.nif),
    });
    if (existente) return "Já existe um cliente registado com este NIF.";
  }
  return null;
}

/** Cria a ficha do cliente logo após a criação da conta. */
export async function createClientProfileFromSignUp(userId: string, body: SignUpBody): Promise<void> {
  const parsed = registoClienteSchema.safeParse(toRegisto(body));
  // Já foi validado no hook "before"; esta verificação só protege os tipos.
  if (!parsed.success) throw new Error("Dados de registo inválidos.");
  const d = parsed.data;

  await db
    .insert(clients)
    .values({
      userId,
      tipo: d.tipo,
      nomeEmpresa: d.tipo === "empresa" ? (d.nomeEmpresa ?? null) : null,
      nif: d.nif || null,
      consentimentoEm: new Date(),
    })
    .onConflictDoNothing({ target: clients.userId });
}
