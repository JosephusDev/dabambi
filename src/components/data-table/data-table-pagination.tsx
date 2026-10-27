"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUrlParams } from "./data-table-toolbar";

/** Paginação no servidor: muda o parâmetro `pagina` do URL. */
export function DataTablePagination({ page, pageCount, total }: { page: number; pageCount: number; total: number }) {
  const { setParams, pending } = useUrlParams();
  if (total === 0) return null;

  return (
    <nav aria-label="Paginação" className="mt-4 flex items-center justify-between gap-4 text-sm">
      <p className="text-muted-foreground">
        {total} registo{total === 1 ? "" : "s"} · página {page} de {pageCount}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || pending}
          onClick={() => setParams({ pagina: String(page - 1) })}
        >
          <ChevronLeft aria-hidden /> Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pageCount || pending}
          onClick={() => setParams({ pagina: String(page + 1) })}
        >
          Seguinte <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
