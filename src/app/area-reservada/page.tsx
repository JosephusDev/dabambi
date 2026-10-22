/**
 * Encaminhamento após o login ou a confirmação do e-mail: cada perfil vai para a sua área.
 * (Se vier um callbackUrl interno permitido ao perfil, vai para lá.)
 */
import { redirect } from "next/navigation";
import { canAccessPath, ROLE_HOME, safeCallbackUrl } from "@/lib/roles";
import { requireUser } from "@/server/auth/session";

export default async function AreaReservadaPage({ searchParams }: PageProps<"/area-reservada">) {
  const ctx = await requireUser();
  const { callbackUrl } = await searchParams;
  const destino = safeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : null);
  redirect(destino && canAccessPath(ctx.role, destino) ? destino : ROLE_HOME[ctx.role]);
}
