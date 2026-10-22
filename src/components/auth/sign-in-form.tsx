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
import { safeCallbackUrl } from "@/lib/roles";
import { entrarSchema } from "@/lib/validations/auth";

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl"));
  const [erro, setErro] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const form = useForm({ resolver: zodResolver(entrarSchema), defaultValues: { email: "", palavraPasse: "" } });

  const onSubmit = form.handleSubmit(async ({ email, palavraPasse }) => {
    setErro(null);
    setPending(true);
    const { error } = await authClient.signIn.email({
      email,
      password: palavraPasse,
      // Depois do login, /area-reservada envia cada perfil para a sua área (ou para o destino pedido).
      callbackURL: callbackUrl ?? "/area-reservada",
    });
    setPending(false);
    if (error) {
      setErro(authErrorMessage(error));
      return;
    }
    toast.success("Sessão iniciada.");
    router.replace(callbackUrl ? `/area-reservada?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/area-reservada");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Entrar">
      <FieldGroup>
        {params.get("verificado") ? (
          <Alert>
            <AlertDescription>E-mail confirmado. Já pode entrar.</AlertDescription>
          </Alert>
        ) : null}
        {erro ? (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        ) : null}
        <FormInput control={form.control} name="email" label="E-mail" type="email" autoComplete="email" />
        <FormInput
          control={form.control}
          name="palavraPasse"
          label="Palavra-passe"
          type="password"
          autoComplete="current-password"
        />
        <div className="-mt-2 text-right text-sm">
          <Link href="/recuperar-palavra-passe" className="text-brand underline-offset-4 hover:underline">
            Esqueceu-se da palavra-passe?
          </Link>
        </div>
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Spinner aria-hidden /> : null}
          {pending ? "A entrar…" : "Entrar"}
        </Button>
      </FieldGroup>
    </form>
  );
}
