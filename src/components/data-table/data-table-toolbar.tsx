"use client";

/**
 * Barra de filtros das Data Tables: pesquisa (com atraso de 350 ms) e filtros por valor,
 * guardados no URL. Mudar um filtro volta sempre à página 1.
 */
import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

export type FiltroOpcoes = { param: string; label: string; opcoes: { value: string; label: string }[] };

export function useUrlParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function setParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    if (!("pagina" in updates)) next.delete("pagina");
    const qs = next.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }
  return { params, setParams, pending };
}

export function DataTableToolbar({
  placeholder,
  filtros = [],
  accoes,
}: {
  placeholder: string;
  filtros?: FiltroOpcoes[];
  accoes?: ReactNode;
}) {
  const { params, setParams, pending } = useUrlParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const primeira = useRef(true);

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    const t = setTimeout(() => setParams({ q: q.trim() || null }), 350);
    return () => clearTimeout(t);
    // setParams muda a cada render; só queremos reagir ao texto escrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const temFiltros = Boolean(params.get("q")) || filtros.some((f) => params.get(f.param));

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <InputGroup className="sm:max-w-xs">
        <InputGroupAddon>{pending ? <Spinner aria-hidden /> : <Search aria-hidden />}</InputGroupAddon>
        <InputGroupInput
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
      </InputGroup>
      {filtros.map((f) => (
        <Select
          key={f.param}
          value={params.get(f.param) ?? "todos"}
          onValueChange={(v) => setParams({ [f.param]: v === "todos" ? null : v })}
        >
          <SelectTrigger className="sm:w-48" aria-label={f.label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">{f.label}: todos</SelectItem>
            {f.opcoes.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {temFiltros ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQ("");
            setParams(Object.fromEntries([["q", null], ...filtros.map((f) => [f.param, null])]));
          }}
        >
          <X aria-hidden /> Limpar filtros
        </Button>
      ) : null}
      {accoes ? <div className="flex gap-2 sm:ml-auto">{accoes}</div> : null}
    </div>
  );
}
