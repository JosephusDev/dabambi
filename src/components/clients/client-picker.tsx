"use client";

/**
 * Seleccionador de cliente com pesquisa NO SERVIDOR (combobox acessível: Command + Popover).
 */
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { searchClientsAction } from "@/server/actions/workflow";

export type ClienteOpcao = { id: string; nome: string; detalhe: string };

export function ClientPicker({
  value,
  onChange,
  id,
  disabled,
  invalid,
}: {
  value: ClienteOpcao | null;
  onChange: (c: ClienteOpcao) => void;
  id?: string;
  disabled?: boolean;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [opcoes, setOpcoes] = useState<ClienteOpcao[]>([]);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(
      () =>
        startTransition(async () => {
          const r = await searchClientsAction({ q });
          if (r.ok) setOpcoes(r.data);
        }),
      250,
    );
    return () => clearTimeout(t);
  }, [q, open]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value ? value.nome : "Escolha o cliente…"}
          </span>
          <ChevronsUpDown className="opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Nome, empresa, NIF ou telefone…" value={q} onValueChange={setQ} />
          <CommandList>
            {pending ? (
              <div className="flex justify-center p-4">
                <Spinner aria-label="A pesquisar" />
              </div>
            ) : (
              <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
            )}
            <CommandGroup>
              {opcoes.map((c) => (
                <CommandItem
                  key={c.id}
                  value={c.id}
                  onSelect={() => {
                    onChange(c);
                    setOpen(false);
                  }}
                >
                  <Check className={cn("size-4", value?.id === c.id ? "opacity-100" : "opacity-0")} aria-hidden />
                  <span className="flex flex-col">
                    <span>{c.nome}</span>
                    <span className="text-xs text-muted-foreground">{c.detalhe}</span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
