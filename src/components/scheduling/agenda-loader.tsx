"use client";

/**
 * O FullCalendar mede o ecrã e só funciona no browser: é carregado sem SSR,
 * com um esqueleto enquanto o código (só desta página) é descarregado.
 */
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export const AgendaLoader = dynamic(() => import("./consultant-agenda").then((m) => m.ConsultantAgenda), {
  ssr: false,
  loading: () => <Skeleton className="h-[640px] w-full rounded-xl" />,
});
