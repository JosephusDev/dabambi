/**
 * GET /api/propostas/[id]/pdf — descarrega o PDF da proposta.
 * Permissões: o cliente só a sua (e nunca rascunhos); o consultor só as suas; o admin todas.
 */
import { z } from "zod";
import { requireRoleApi } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { gerarPdfComDiagnostico } from "@/server/pdf/safe-render";
import { getConteudoSite } from "@/server/site";
import { clientIdOfUser } from "@/server/services/clients";
import { consultantIdOfUser } from "@/server/services/catalog";
import { getProposal, type ViewerCtx } from "@/server/services/proposals";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: RouteContext<"/api/propostas/[id]/pdf">) {
  const auth = await requireRoleApi("admin", "consultor", "cliente");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return Response.json({ error: "Proposta inválida." }, { status: 400 });

  let viewer: ViewerCtx;
  if (auth.ctx.role === "cliente") {
    const clientId = await clientIdOfUser(db, auth.ctx.userId);
    if (!clientId) return Response.json({ error: "Sem permissão." }, { status: 403 });
    viewer = { role: "cliente", clientId };
  } else if (auth.ctx.role === "consultor") {
    const consultantId = await consultantIdOfUser(db, auth.ctx.userId);
    if (!consultantId) return Response.json({ error: "Sem permissão." }, { status: 403 });
    viewer = { role: "consultor", consultantId };
  } else {
    viewer = { role: "admin" };
  }

  const proposta = await getProposal(db, viewer, id);
  // 404 (e não 403) para não revelar a existência de propostas de outros clientes.
  if (!proposta) return Response.json({ error: "Proposta não encontrada." }, { status: 404 });

  const r = await gerarPdfComDiagnostico(
    async () =>
      (await import("@/server/pdf/proposal-pdf")).renderProposalPdf(proposta, (await getConteudoSite()).contactos),
    { contexto: "proposta", mostrarDetalhe: auth.ctx.role === "admin" },
  );
  if (!r.ok) return r.response;
  const pdf = r.pdf;
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${proposta.numero}.pdf"`,
      // Documento privado: nunca guardar em caches partilhadas.
      "Cache-Control": "private, no-store",
    },
  });
}
