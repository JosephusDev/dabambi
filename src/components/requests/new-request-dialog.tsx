"use client";

/**
 * Novo pedido: pelo cliente (para si) ou pela equipa (em nome de um cliente).
 */
import { Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { type ClienteOpcao, ClientPicker } from "@/components/clients/client-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { createMyRequestAction, createRequestForClientAction } from "@/server/actions/workflow";

export function NewRequestDialog({
  modo,
  servicos,
}: {
  modo: "cliente" | "equipa";
  servicos: { id: string; nome: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [cliente, setCliente] = useState<ClienteOpcao | null>(null);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [erros, setErros] = useState<Record<string, string[]>>({});
  const [pending, startTransition] = useTransition();

  function submeter(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const dados = { titulo, descricao: descricao || undefined, serviceId: serviceId || undefined };
      const r =
        modo === "cliente"
          ? await createMyRequestAction(dados)
          : await createRequestForClientAction({ ...dados, clientId: cliente?.id });
      if (!r.ok) {
        setErros(r.fieldErrors ?? {});
        toast.error(r.error);
        return;
      }
      toast.success(r.message ?? "Pedido criado.");
      setOpen(false);
      setTitulo("");
      setDescricao("");
      setServiceId("");
      setCliente(null);
      setErros({});
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden /> Novo pedido
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo pedido</DialogTitle>
          <DialogDescription>
            {modo === "cliente"
              ? "Diga-nos o que precisa. Pode acompanhar cada fase do pedido nesta página."
              : "Registe um pedido em nome de um cliente (fica atribuído a si)."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submeter} noValidate>
          <FieldGroup>
            {modo === "equipa" ? (
              <Field data-invalid={Boolean(erros.clientId)}>
                <FieldLabel htmlFor="pedido-cliente">Cliente</FieldLabel>
                <ClientPicker
                  id="pedido-cliente"
                  value={cliente}
                  onChange={setCliente}
                  invalid={Boolean(erros.clientId)}
                />
                {erros.clientId ? <FieldError>{erros.clientId[0]}</FieldError> : null}
              </Field>
            ) : null}
            <Field data-invalid={Boolean(erros.titulo)}>
              <FieldLabel htmlFor="pedido-titulo">Título</FieldLabel>
              <Input
                id="pedido-titulo"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: Legalizar uma cantina no Negage"
                aria-invalid={Boolean(erros.titulo)}
              />
              {erros.titulo ? <FieldError>{erros.titulo[0]}</FieldError> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="pedido-servico">Serviço (opcional)</FieldLabel>
              <Select value={serviceId || "nenhum"} onValueChange={(v) => setServiceId(v === "nenhum" ? "" : v)}>
                <SelectTrigger id="pedido-servico">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Não sei / outro</SelectItem>
                  {servicos.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="pedido-descricao">Descrição (opcional)</FieldLabel>
              <Textarea
                id="pedido-descricao"
                rows={4}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </Field>
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner aria-hidden /> : null} Registar pedido
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
