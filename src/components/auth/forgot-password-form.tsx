"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormInput } from "@/components/forms/form-fields";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { recuperarSchema } from "@/lib/validations/auth";

export function ForgotPasswordForm() {
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const form = useForm({ resolver: zodResolver(recuperarSchema), defaultValues: { email: "" } });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setErro(null);
    setPending(true);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/redefinir-palavra-passe" });
    setPending(false);
    // Por segurança mostramos a mesma mensagem quer o e-mail exista quer não (evita enumerar contas).
    if (error && error.status === 429) {
      setErro(authErrorMessage(error));
      return;
    }
    setEnviado(true);
  });

  if (enviado) {
    return (
      <Alert>
        <MailCheck aria-hidden />
        <AlertTitle>Verifique o seu e-mail</AlertTitle>
        <AlertDescription>
          Se existir uma conta com esse endereço, enviámos um link para redefinir a palavra-passe. O link expira dentro
          de 1 hora.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Recuperar palavra-passe">
      <FieldGroup>
        {erro ? (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        ) : null}
        <FormInput control={form.control} name="email" label="E-mail da conta" type="email" autoComplete="email" />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Spinner aria-hidden /> : null}
          Enviar link de recuperação
        </Button>
      </FieldGroup>
    </form>
  );
}
