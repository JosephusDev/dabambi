"use client";

/**
 * Registo de um cliente pela administração (ex.: atendimento presencial no escritório).
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { FormCheckbox, FormInput, FormSelect } from "@/components/forms/form-fields";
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
import { type NovoClienteInput, novoClienteSchema } from "@/lib/validations/management";
import { createClientAction } from "@/server/actions/management";

const VAZIO: NovoClienteInput = {
  nome: "",
  email: "",
  telefone: "",
  tipo: "particular",
  nomeEmpresa: "",
  nif: "",
  endereco: "",
  provincia: "Uíge",
  palavraPasse: "",
  consentimento: false,
};

export function NewClientDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<NovoClienteInput>({ resolver: zodResolver(novoClienteSchema), defaultValues: VAZIO });
  const tipo = useWatch({ control: form.control, name: "tipo" });

  const onSubmit = form.handleSubmit((dados) =>
    startTransition(async () => {
      const r = await createClientAction(dados);
      if (!r.ok) {
        for (const [campo, msgs] of Object.entries(r.fieldErrors ?? {})) {
          form.setError(campo as keyof NovoClienteInput, { message: msgs[0] });
        }
        toast.error(r.error);
        return;
      }
      toast.success("Cliente criado. Entregue-lhe o e-mail e a palavra-passe de acesso.");
      setOpen(false);
      form.reset(VAZIO);
      router.push(`/admin/clientes/${r.data.id}`);
    }),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus aria-hidden /> Novo cliente
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Novo cliente</DialogTitle>
          <DialogDescription>
            A conta fica activa de imediato; o cliente pode mudar os dados no perfil.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate aria-label="Novo cliente">
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput control={form.control} name="nome" label="Nome completo" />
              <FormSelect
                control={form.control}
                name="tipo"
                label="Tipo"
                opcoes={[
                  { value: "particular", label: "Particular" },
                  { value: "empresa", label: "Empresa" },
                ]}
              />
            </div>
            {tipo === "empresa" ? (
              <FormInput control={form.control} name="nomeEmpresa" label="Nome da empresa" />
            ) : null}
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput control={form.control} name="email" label="E-mail" type="email" />
              <FormInput control={form.control} name="telefone" label="Telefone" type="tel" placeholder="923 456 789" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormInput control={form.control} name="nif" label="NIF" />
              <FormInput control={form.control} name="provincia" label="Província" />
            </div>
            <FormInput control={form.control} name="endereco" label="Endereço" />
            <FormInput
              control={form.control}
              name="palavraPasse"
              label="Palavra-passe inicial"
              type="text"
              autoComplete="off"
              description="Mín. 8 caracteres, com letras e algarismos. Entregue-a ao cliente em mão."
            />
            <FormCheckbox
              control={form.control}
              name="consentimento"
              label="O cliente autorizou o tratamento dos seus dados (Lei n.º 22/11)."
            />
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner aria-hidden /> : null} Criar cliente
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
