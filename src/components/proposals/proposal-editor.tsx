"use client";

/**
 * Editor de propostas (RF09): cliente, pedido associado, itens a partir dos serviços
 * (quantidade, preço, desconto), validade e observações.
 * O total mostrado é uma PRÉ-VISUALIZAÇÃO; o valor gravado é recalculado no servidor.
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Save, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { type ClienteOpcao, ClientPicker } from "@/components/clients/client-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatKz } from "@/lib/format";
import { ESTADO_PEDIDO_LABEL } from "@/lib/labels";
import { fromCents, lineTotalCents } from "@/lib/money";
import { type PropostaFormInput, propostaSchema } from "@/lib/validations/workflow";
import { createProposalAction, openRequestsOfClientAction, updateProposalAction } from "@/server/actions/workflow";
import type { EstadoPedido } from "@/server/db/schema/enums";

type Servico = { id: string; nome: string; precoReferencia: string };

/** Total de uma linha para pré-visualização (ignora linhas ainda incompletas). */
function totalLinha(i: { quantidade: number; precoUnitario: string; desconto: string }) {
  try {
    return lineTotalCents(i.quantidade, i.precoUnitario || "0", i.desconto || "0");
  } catch {
    return 0n;
  }
}

export function ProposalEditor({
  servicos,
  inicial,
  clienteInicial,
  propostaId,
}: {
  servicos: Servico[];
  inicial: PropostaFormInput;
  clienteInicial: ClienteOpcao | null;
  /** Presente ao editar um rascunho. */
  propostaId?: string;
}) {
  const router = useRouter();
  const [cliente, setCliente] = useState<ClienteOpcao | null>(clienteInicial);
  const [pedidos, setPedidos] = useState<{ id: string; titulo: string; estado: EstadoPedido }[]>([]);
  const [pending, startTransition] = useTransition();
  const form = useForm<PropostaFormInput>({ resolver: zodResolver(propostaSchema), defaultValues: inicial });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "itens" });
  const itens = useWatch({ control: form.control, name: "itens" });
  const total = (itens ?? []).reduce((acc, i) => acc + totalLinha(i), 0n);

  // Ao escolher o cliente, carrega os seus pedidos em aberto (para associar à proposta).
  useEffect(() => {
    if (!cliente) return;
    let activo = true;
    openRequestsOfClientAction({ clientId: cliente.id }).then((r) => {
      if (activo && r.ok) setPedidos(r.data);
    });
    return () => {
      activo = false;
    };
  }, [cliente]);

  function submeter(enviar: boolean) {
    return form.handleSubmit((dados) =>
      startTransition(async () => {
        const r = propostaId
          ? await updateProposalAction({ id: propostaId, dados, enviar })
          : await createProposalAction({ dados, enviar });
        if (!r.ok) {
          for (const [campo, msgs] of Object.entries(r.fieldErrors ?? {})) {
            form.setError(campo.replace(/^dados\./, "") as keyof PropostaFormInput, { message: msgs[0] });
          }
          toast.error(r.error);
          return;
        }
        toast.success(enviar ? "Proposta enviada ao cliente." : "Rascunho guardado.");
        router.push(`/consultor/propostas/${r.data.id}`);
        router.refresh();
      }),
    )();
  }

  const erroItens = form.formState.errors.itens?.root?.message ?? form.formState.errors.itens?.message;

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      noValidate
      aria-label="Proposta"
      className="grid gap-6 lg:grid-cols-[1fr_300px]"
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Cliente</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field data-invalid={Boolean(form.formState.errors.clientId)}>
                <FieldLabel htmlFor="proposta-cliente">Cliente</FieldLabel>
                <ClientPicker
                  id="proposta-cliente"
                  value={cliente}
                  disabled={Boolean(propostaId)}
                  invalid={Boolean(form.formState.errors.clientId)}
                  onChange={(c) => {
                    setCliente(c);
                    form.setValue("clientId", c.id, { shouldValidate: true });
                    form.setValue("requestId", "");
                  }}
                />
                {form.formState.errors.clientId ? <FieldError errors={[form.formState.errors.clientId]} /> : null}
              </Field>
              <Controller
                control={form.control}
                name="requestId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="proposta-pedido">Pedido associado (opcional)</FieldLabel>
                    <Select
                      value={field.value || "nenhum"}
                      onValueChange={(v) => field.onChange(v === "nenhum" ? "" : v)}
                      disabled={!cliente}
                    >
                      <SelectTrigger id="proposta-pedido">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nenhum">Nenhum</SelectItem>
                        {pedidos.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.titulo} ({ESTADO_PEDIDO_LABEL[p.estado]})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              <h2>Serviços</h2>
            </CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const s = servicos[0];
                if (s) append({ serviceId: s.id, quantidade: 1, precoUnitario: s.precoReferencia, desconto: "0" });
              }}
            >
              <Plus aria-hidden /> Adicionar serviço
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {fields.length === 0 ? (
              <p className="text-sm text-muted-foreground">Adicione pelo menos um serviço.</p>
            ) : null}
            {fields.map((f, idx) => {
              const erros = form.formState.errors.itens?.[idx];
              const item = itens?.[idx];
              return (
                <fieldset
                  key={f.id}
                  className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[2fr_80px_1fr_90px_auto] sm:items-end"
                >
                  <legend className="sr-only">Item {idx + 1}</legend>
                  <Controller
                    control={form.control}
                    name={`itens.${idx}.serviceId`}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor={`item-servico-${idx}`}>Serviço</FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={(v) => {
                            field.onChange(v);
                            const s = servicos.find((x) => x.id === v);
                            if (s) form.setValue(`itens.${idx}.precoUnitario`, s.precoReferencia);
                          }}
                        >
                          <SelectTrigger id={`item-servico-${idx}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {servicos.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                {s.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`itens.${idx}.quantidade`}
                    render={({ field }) => (
                      <Field data-invalid={Boolean(erros?.quantidade)}>
                        <FieldLabel htmlFor={`item-qtd-${idx}`}>Qtd.</FieldLabel>
                        <Input
                          id={`item-qtd-${idx}`}
                          type="number"
                          min={1}
                          value={Number.isFinite(field.value) ? field.value : ""}
                          onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : e.target.valueAsNumber)}
                          aria-invalid={Boolean(erros?.quantidade)}
                        />
                      </Field>
                    )}
                  />
                  <Field data-invalid={Boolean(erros?.precoUnitario)}>
                    <FieldLabel htmlFor={`item-preco-${idx}`}>Preço unit. (Kz)</FieldLabel>
                    <Input
                      id={`item-preco-${idx}`}
                      inputMode="decimal"
                      {...form.register(`itens.${idx}.precoUnitario`)}
                      aria-invalid={Boolean(erros?.precoUnitario)}
                    />
                  </Field>
                  <Field data-invalid={Boolean(erros?.desconto)}>
                    <FieldLabel htmlFor={`item-desc-${idx}`}>Desc. %</FieldLabel>
                    <Input
                      id={`item-desc-${idx}`}
                      inputMode="decimal"
                      {...form.register(`itens.${idx}.desconto`)}
                      aria-invalid={Boolean(erros?.desconto)}
                    />
                  </Field>
                  <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
                    <span className="text-sm font-medium tabular-nums">
                      {item ? formatKz(fromCents(totalLinha(item))) : "—"}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover item ${idx + 1}`}
                      onClick={() => remove(idx)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                  {erros ? (
                    <p className="text-sm text-destructive sm:col-span-5">
                      {erros.quantidade?.message ??
                        erros.precoUnitario?.message ??
                        erros.desconto?.message ??
                        erros.serviceId?.message}
                    </p>
                  ) : null}
                </fieldset>
              );
            })}
            {erroItens ? <p className="text-sm text-destructive">{erroItens}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="grid gap-5 pt-6 sm:grid-cols-[200px_1fr]">
            <Field data-invalid={Boolean(form.formState.errors.validade)}>
              <FieldLabel htmlFor="proposta-validade">Válida até</FieldLabel>
              <Input
                id="proposta-validade"
                type="date"
                {...form.register("validade")}
                aria-invalid={Boolean(form.formState.errors.validade)}
              />
              {form.formState.errors.validade ? <FieldError errors={[form.formState.errors.validade]} /> : null}
            </Field>
            <Field>
              <FieldLabel htmlFor="proposta-obs">Observações (aparecem no PDF)</FieldLabel>
              <Textarea id="proposta-obs" rows={3} {...form.register("observacoes")} />
            </Field>
          </CardContent>
        </Card>
      </div>

      <aside>
        <Card className="lg:sticky lg:top-20">
          <CardContent className="space-y-4 p-5">
            <p className="text-sm text-muted-foreground">Total (pré-visualização)</p>
            <p className="text-3xl font-bold tabular-nums">{formatKz(fromCents(total))}</p>
            <p className="text-xs text-muted-foreground">O total final é recalculado no servidor ao guardar.</p>
            <div className="grid gap-2">
              <Button type="button" variant="outline" disabled={pending} onClick={() => submeter(false)}>
                {pending ? <Spinner aria-hidden /> : <Save aria-hidden />} Guardar rascunho
              </Button>
              <Button type="button" disabled={pending} onClick={() => submeter(true)}>
                {pending ? <Spinner aria-hidden /> : <Send aria-hidden />} Guardar e enviar
              </Button>
            </div>
          </CardContent>
        </Card>
      </aside>
    </form>
  );
}
