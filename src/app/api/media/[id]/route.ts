/**
 * GET /api/media/[id] — imagem pública do site (banners, fundos, fotografias da equipa).
 * As imagens nunca mudam (uma imagem nova tem um id novo), por isso a cache é longa e imutável:
 * depois da primeira visita, o browser e a CDN da Vercel já não chegam à BD.
 */
import { z } from "zod";
import { db } from "@/server/db/client";
import { obterImagem } from "@/server/services/site-content";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: RouteContext<"/api/media/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Imagem não encontrada.", { status: 404 });

  const img = await obterImagem(db, id);
  if (!img) return new Response("Imagem não encontrada.", { status: 404 });

  return new Response(new Uint8Array(img.dados), {
    headers: {
      "Content-Type": img.mime,
      "Content-Length": String(img.dados.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
