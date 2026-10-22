import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto mostrado pelos `loading.tsx` enquanto a página carrega no servidor. */
export function PageSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="A carregar">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-64" />
      <span className="sr-only">A carregar…</span>
    </div>
  );
}
