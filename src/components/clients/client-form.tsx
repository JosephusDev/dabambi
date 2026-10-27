"use client";

/**
 * Ficha do cliente. Usada pelo próprio cliente (perfil) e pelo administrador.
 * No modo "proprio" o servidor usa o clientId da sessão — o formulário nem o envia.
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { FormInput, FormSelect } from "@/components/forms/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { type FichaClienteInput, fichaClienteSchema } from "@/lib/validations/management";
import { updateClientAction, updateMyProfileAction } from "@/server/actions/management";

const TIPOS = [
  { value: "particular", label: "Particular" },
  { value: "empresa", label: "Empresa" },
] as const;

export function ClientForm({
  valores,
  modo,
  clientId,
}: {
  valores: FichaClienteInput;
  modo: "proprio" | "admin";
  clientId?: string;
}) {
  const [pending, startTransition] = useTransition();
  const form = useForm<FichaClienteInput>({ resolver: zodResolver(fichaClienteSchema), defaultValues: valores });
  const tipo = useWatch({ control: form.control, name: "tipo" });

  const onSubmit = form.handleSubmit((dados) =>
    startTransition(async () => {
      const r =
        modo === "admin" && clientId
          ? await updateClientAction({ clientId, dados })
          : await updateMyProfileAction(dados);
      if (r.ok) {
        toast.success(r.message ?? "Guardado.");
        form.reset(dados);
      } else {
        for (const [campo, msgs] of Object.entries(r.fieldErrors ?? {})) {
          form.setError(campo.replace(/^dados\./, "") as keyof FichaClienteInput, { message: msgs[0] });
        }
        toast.error(r.error);
      }
    }),
  );

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Dados do cliente">
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput control={form.control} name="nome" label="Nome completo" autoComplete="name" />
          <FormInput control={form.control} name="telefone" label="Telefone" type="tel" autoComplete="tel" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormSelect control={form.control} name="tipo" label="Tipo de cliente" opcoes={TIPOS} />
          <FormInput control={form.control} name="nif" label="NIF" autoComplete="off" />
        </div>
        {tipo === "empresa" ? (
          <FormInput control={form.control} name="nomeEmpresa" label="Nome da empresa" autoComplete="organization" />
        ) : null}
        <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
          <FormInput control={form.control} name="endereco" label="Endereço" autoComplete="street-address" />
          <FormInput control={form.control} name="provincia" label="Província" autoComplete="address-level1" />
        </div>
        <div>
          <Button type="submit" disabled={pending || !form.formState.isDirty}>
            {pending ? <Spinner aria-hidden /> : null} Guardar alterações
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
