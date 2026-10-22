"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormInput } from "@/components/forms/form-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { redefinirSchema } from "@/lib/validations/auth";

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const tokenInvalido = params.get("error") === "INVALID_TOKEN" || !token;
  const [erro, setErro] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const form = useForm({
    resolver: zodResolver(redefinirSchema),
    defaultValues: { palavraPasse: "", confirmarPalavraPasse: "" },
  });

  const onSubmit = form.handleSubmit(async ({ palavraPasse }) => {
    if (!token) return;
    setErro(null);
    setPending(true);
    const { error } = await authClient.resetPassword({ newPassword: palavraPasse, token });
    setPending(false);
    if (error) {
      setErro(authErrorMessage(error));
      return;
    }
    toast.success("Palavra-passe alterada. Entre com a nova palavra-passe.");
    router.replace("/entrar");
  });

  if (tokenInvalido) {
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription>
          O link é inválido ou expirou.{" "}
          <Link href="/recuperar-palavra-passe" className="font-medium underline underline-offset-4">
            Peça um novo link
          </Link>
          .
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Redefinir palavra-passe">
      <FieldGroup>
        {erro ? (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        ) : null}
        <FormInput
          control={form.control}
          name="palavraPasse"
          label="Nova palavra-passe"
          type="password"
          autoComplete="new-password"
          description="Mínimo de 8 caracteres, com letras e algarismos."
        />
        <FormInput
          control={form.control}
          name="confirmarPalavraPasse"
          label="Confirmar nova palavra-passe"
          type="password"
          autoComplete="new-password"
        />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Spinner aria-hidden /> : null}
          Guardar nova palavra-passe
        </Button>
      </FieldGroup>
    </form>
  );
}
