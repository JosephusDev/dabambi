/**
 * Geração de PDF com diagnóstico.
 *
 * O módulo de PDF é importado DENTRO do try: assim apanham-se também erros que aconteçam ao
 * carregar a biblioteca (e não só ao gerar). O erro completo vai para os logs do servidor
 * (Vercel → Logs); a resposta só inclui o motivo técnico quando quem pede é administrador.
 */
import "server-only";
import { randomUUID } from "node:crypto";

export async function gerarPdfComDiagnostico(
  gerar: () => Promise<Buffer>,
  opts: { contexto: string; mostrarDetalhe: boolean },
): Promise<{ ok: true; pdf: Buffer } | { ok: false; response: Response }> {
  try {
    return { ok: true, pdf: await gerar() };
  } catch (error) {
    const ref = randomUUID().slice(0, 8);
    console.error(`[pdf:${opts.contexto}] ref=${ref}`, error);
    const detalhe = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    return {
      ok: false,
      response: Response.json(
        {
          error: `Não foi possível gerar o PDF. Referência: ${ref}.`,
          ...(opts.mostrarDetalhe ? { detalhe } : {}),
        },
        { status: 500 },
      ),
    };
  }
}
