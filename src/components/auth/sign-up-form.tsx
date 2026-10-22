"use client";

/**
 * Registo de cliente (RF02). O consentimento é obrigatório e a data é guardada no servidor.
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { FormCheckbox, FormInput } from "@/components/forms/form-fields";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { type RegistoClienteFormInput, registoClienteFormSchema } from "@/lib/validations/auth";

export function SignUpForm() {
  const [erro, setErro] = useState<string | null>(null);
  const [enviadoPara, setEnviadoPara] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const form = useForm<RegistoClienteFormInput>({
    resolver: zodResolver(registoClienteFormSchema),
    defaultValues: {
      tipo: "particular",
      nome: "",
      nomeEmpresa: "",
      nif: "",
      email: "",
      telefone: "",
      palavraPasse: "",
      confirmarPalavraPasse: "",
      consentimento: false,
    },
  });
  const tipo = useWatch({ control: form.control, name: "tipo" });

  const onSubmit = form.handleSubmit(async (v) => {
    setErro(null);
    setPending(true);
    // Os campos extra (tipo, NIF, consentimento…) seguem no mesmo pedido e são validados
    // de novo no servidor, pelo mesmo schema, no hook do Better Auth (src/server/auth/sign-up.ts).
    const corpo = {
      name: v.nome,
      email: v.email,
      password: v.palavraPasse,
      phone: v.telefone,
      callbackURL: "/area-reservada",
      tipo: v.tipo,
      nomeEmpresa: v.tipo === "empresa" ? (v.nomeEmpresa ?? "") : "",
      nif: v.nif ?? "",
      consentimento: v.consentimento,
    };
    const { error } = await authClient.signUp.email(corpo);
    setPending(false);
    if (error) {
      setErro(authErrorMessage(error));
      return;
    }
    setEnviadoPara(v.email);
  });

  if (enviadoPara) {
    return (
      <Alert>
        <MailCheck aria-hidden />
        <AlertTitle>Confirme o seu e-mail</AlertTitle>
        <AlertDescription>
          Enviámos um link de confirmação para <strong>{enviadoPara}</strong>. Abra-o para activar a conta. Se não o
          encontrar, verifique a pasta de spam.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Criar conta">
      <FieldGroup>
        {erro ? (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        ) : null}

        <Controller
          control={form.control}
          name="tipo"
          render={({ field }) => (
            <FieldSet>
              <FieldLegend variant="label">Tipo de cliente</FieldLegend>
              <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["particular", "Particular"],
                    ["empresa", "Empresa"],
                  ] as const
                ).map(([valor, etiqueta]) => (
                  <Field key={valor} orientation="horizontal" className="rounded-md border p-3">
                    <RadioGroupItem value={valor} id={`tipo-${valor}`} />
                    <FieldLabel htmlFor={`tipo-${valor}`} className="font-normal">
                      {etiqueta}
                    </FieldLabel>
                  </Field>
                ))}
              </RadioGroup>
            </FieldSet>
          )}
        />

        <FormInput control={form.control} name="nome" label="Nome completo" autoComplete="name" />
        {tipo === "empresa" ? (
          <FormInput control={form.control} name="nomeEmpresa" label="Nome da empresa" autoComplete="organization" />
        ) : null}
        <FormInput
          control={form.control}
          name="nif"
          label={tipo === "empresa" ? "NIF da empresa" : "NIF ou n.º do BI (opcional)"}
          autoComplete="off"
        />
        <FormInput control={form.control} name="email" label="E-mail" type="email" autoComplete="email" />
        <FormInput
          control={form.control}
          name="telefone"
          label="Telefone"
          type="tel"
          autoComplete="tel"
          placeholder="923 456 789"
        />
        <FormInput
          control={form.control}
          name="palavraPasse"
          label="Palavra-passe"
          type="password"
          autoComplete="new-password"
          description="Mínimo de 8 caracteres, com letras e algarismos."
        />
        <FormInput
          control={form.control}
          name="confirmarPalavraPasse"
          label="Confirmar palavra-passe"
          type="password"
          autoComplete="new-password"
        />
        <FormCheckbox
          control={form.control}
          name="consentimento"
          label={
            <span>
              Li e aceito a{" "}
              <Link href="/privacidade" className="text-brand underline underline-offset-4" target="_blank">
                Política de Privacidade
              </Link>{" "}
              e autorizo o tratamento dos meus dados pela Dabambi Consultoria.
            </span>
          }
        />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Spinner aria-hidden /> : null}
          {pending ? "A criar conta…" : "Criar conta"}
        </Button>
      </FieldGroup>
    </form>
  );
}
