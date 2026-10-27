"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { FormInput, FormSelect } from "@/components/forms/form-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { type NovoUtilizadorInput, novoUtilizadorSchema } from "@/lib/validations/management";
import { createStaffAction } from "@/server/actions/management";

const VAZIO: NovoUtilizadorInput = {
  nome: "",
  email: "",
  telefone: "",
  perfil: "consultor",
  especialidade: "",
  palavraPasse: "",
};

/** Nova conta de equipa. Clientes criam-se em Clientes (precisam de ficha e consentimento). */
export function NewUserDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<NovoUtilizadorInput>({ resolver: zodResolver(novoUtilizadorSchema), defaultValues: VAZIO });
  const perfil = useWatch({ control: form.control, name: "perfil" });

  const onSubmit = form.handleSubmit((dados) =>
    startTransition(async () => {
      const r = await createStaffAction(dados);
      if (!r.ok) {
        for (const [campo, msgs] of Object.entries(r.fieldErrors ?? {})) {
          form.setError(campo as keyof NovoUtilizadorInput, { message: msgs[0] });
        }
        toast.error(r.error);
        return;
      }
      toast.success(r.message ?? "Conta criada.");
      setOpen(false);
      form.reset(VAZIO);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus aria-hidden /> Nova conta de equipa
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nova conta de equipa</DialogTitle>
          <DialogDescription>Administradores e consultores. Para clientes, use a página Clientes.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate aria-label="Nova conta">
          <FieldGroup>
            <FormInput control={form.control} name="nome" label="Nome completo" />
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput control={form.control} name="email" label="E-mail" type="email" />
              <FormInput control={form.control} name="telefone" label="Telefone (opcional)" type="tel" />
            </div>
            <FormSelect
              control={form.control}
              name="perfil"
              label="Perfil"
              opcoes={[
                { value: "consultor", label: "Consultor" },
                { value: "admin", label: "Administrador" },
              ]}
            />
            {perfil === "consultor" ? (
              <FormInput
                control={form.control}
                name="especialidade"
                label="Especialidade"
                placeholder="Ex.: Contabilidade e fiscalidade"
              />
            ) : null}
            <FormInput
              control={form.control}
              name="palavraPasse"
              label="Palavra-passe inicial"
              type="text"
              autoComplete="off"
              description="Mín. 8 caracteres, com letras e algarismos."
            />
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner aria-hidden /> : null} Criar conta
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
