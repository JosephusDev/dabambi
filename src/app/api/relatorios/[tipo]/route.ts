/**
 * GET /api/relatorios/[tipo]?formato=pdf|xlsx&de=AAAA-MM-DD&ate=AAAA-MM-DD — exportação (só admin).
 */
import { z } from "zod";
import { DIA_REGEX } from "@/lib/time";
import { requireRoleApi } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { renderReportExcel } from "@/server/excel/report-excel";
import { gerarPdfComDiagnostico } from "@/server/pdf/safe-render";
import { getConteudoSite } from "@/server/site";
import { isBusinessError } from "@/server/services/errors";
import { buildReport, TIPOS_RELATORIO } from "@/server/services/reports";

export const runtime = "nodejs";
// Margem de segurança: o relatório está limitado a 12 meses e 5000 linhas.
export const maxDuration = 30;

const querySchema = z.object({
  tipo: z.enum(TIPOS_RELATORIO),
  formato: z.enum(["pdf", "xlsx"]),
  de: z.string().regex(DIA_REGEX),
  ate: z.string().regex(DIA_REGEX),
});

export async function GET(request: Request, { params }: RouteContext<"/api/relatorios/[tipo]">) {
  const auth = await requireRoleApi("admin");
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    tipo: (await params).tipo,
    formato: url.searchParams.get("formato"),
    de: url.searchParams.get("de"),
    ate: url.searchParams.get("ate"),
  });
  if (!parsed.success) return Response.json({ error: "Parâmetros inválidos." }, { status: 400 });
  const { tipo, formato, de, ate } = parsed.data;

  try {
    const relatorio = await buildReport(db, tipo, de, ate);
    const nome = `relatorio-${tipo}-${de}-a-${ate}.${formato}`;
    let corpo: Buffer;
    if (formato === "pdf") {
      // Import dinâmico dentro do diagnóstico: apanha também falhas ao carregar a biblioteca de PDF.
      const r = await gerarPdfComDiagnostico(
        async () =>
          (await import("@/server/pdf/report-pdf")).renderReportPdf(relatorio, (await getConteudoSite()).contactos),
        { contexto: `relatorio-${tipo}`, mostrarDetalhe: true },
      );
      if (!r.ok) return r.response;
      corpo = r.pdf;
    } else {
      corpo = await renderReportExcel(relatorio);
    }
    return new Response(new Uint8Array(corpo), {
      headers: {
        "Content-Type":
          formato === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${nome}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (isBusinessError(error)) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
}
