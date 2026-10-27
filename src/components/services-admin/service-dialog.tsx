"use client";

/**
 * Criar ou editar um serviço. O slug é sugerido a partir do nome (pode ser ajustado).
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { type ReactNode, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormInput, FormTextarea } from "@/components/forms/form-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { type ServicoInput, servicoSchema, slugify } from "@/lib/validations/management";
import { createServiceAction, updateServiceAction } from "@/server/actions/management";

const VAZIO: ServicoInput = { nome: "", slug: "", descricao: "", precoReferencia: "", duracaoMin: 60, ativo: true };

export function ServiceDialog({ servico, trigger }: { servico?: ServicoInput & { id: string }; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [slugManual, setSlugManual] = useState(Boolean(servico));
  const form = useForm<ServicoInput>({ resolver: zodResolver(servicoSchema), defaultValues: servico ?? VAZIO });

  const onSubmit = form.handleSubmit((dados) =>
    startTransition(async () => {
      const r = servico ? await updateServiceAction({ id: servico.id, dados }) : await createServiceAction(dados);
      if (!r.ok) {
        for (const [campo, msgs] of Object.entries(r.fieldErrors ?? {})) {
          form.setError(campo.replace(/^dados\./, "") as keyof ServicoInput, { message: msgs[0] });
        }
        toast.error(r.error);
        return;
      }
      toast.success(r.message ?? "Guardado.");
      setOpen(false);
      if (!servico) form.reset(VAZIO);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{servico ? "Editar serviço" : "Novo serviço"}</DialogTitle>
          <DialogDescription>As alterações aparecem de imediato no site público.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate aria-label="Serviço">
          <FieldGroup>
            <Controller
              control={form.control}
              name="nome"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="servico-nome">Nome</FieldLabel>
                  <Input
                    id="servico-nome"
                    {...field}
                    aria-invalid={fieldState.invalid}
                    onChange={(e) => {
                      field.onChange(e);
                      if (!slugManual) form.setValue("slug", slugify(e.target.value), { shouldValidate: true });
                    }}
                  />
                  {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="slug"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="servico-slug">Endereço (slug)</FieldLabel>
                  <Input
                    id="servico-slug"
                    {...field}
                    aria-invalid={fieldState.invalid}
                    onChange={(e) => {
                      setSlugManual(true);
                      field.onChange(e);
                    }}
                  />
                  <FieldDescription>Página pública: /servicos/{field.value || "…"}</FieldDescription>
                  {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />
            <FormTextarea control={form.control} name="descricao" label="Descrição" rows={4} />
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput
                control={form.control}
                name="precoReferencia"
                label="Preço de referência (Kz)"
                inputMode="decimal"
                placeholder="85000"
              />
              <Controller
                control={form.control}
                name="duracaoMin"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="servico-duracao">Duração da reunião (min)</FieldLabel>
                    <Input
                      id="servico-duracao"
                      type="number"
                      min={15}
                      step={15}
                      value={Number.isFinite(field.value) ? field.value : ""}
                      onChange={(e) => field.onChange(e.target.value === "" ? Number.NaN : e.target.valueAsNumber)}
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="ativo"
              render={({ field }) => (
                <Field orientation="horizontal">
                  <Switch id="servico-ativo" checked={field.value} onCheckedChange={field.onChange} />
                  <FieldLabel htmlFor="servico-ativo" className="font-normal">
                    Activo (visível no site e disponível para marcação)
                  </FieldLabel>
                </Field>
              )}
            />
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner aria-hidden /> : null} {servico ? "Guardar alterações" : "Criar serviço"}
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
