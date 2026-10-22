import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Recuperar palavra-passe", robots: { index: false } };

export default function RecuperarPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl">Recuperar palavra-passe</h1>
        </CardTitle>
        <CardDescription>Indique o e-mail da sua conta e enviaremos um link para criar uma nova.</CardDescription>
      </CardHeader>
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
      <CardFooter className="justify-center text-sm">
        <Link href="/entrar" className="font-medium text-brand underline-offset-4 hover:underline">
          Voltar a entrar
        </Link>
      </CardFooter>
    </Card>
  );
}
