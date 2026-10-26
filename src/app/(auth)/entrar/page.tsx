import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default function EntrarPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1 className="text-2xl">Entrar</h1>
        </CardTitle>
        <CardDescription>Aceda à sua área reservada.</CardDescription>
      </CardHeader>
      <CardContent>
        {/* useSearchParams exige um limite de Suspense para a página continuar estática. */}
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <SignInForm />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center text-sm">
        Ainda não tem conta?&nbsp;
        <Link href="/registar" className="font-medium text-brand-blue underline-offset-4 hover:underline">
          Registe-se
        </Link>
      </CardFooter>
    </Card>
  );
}
