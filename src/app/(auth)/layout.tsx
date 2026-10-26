import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="flex h-16 items-center justify-between px-4">
        <Logo height={40} eager />
        <ThemeToggle />
      </header>
      <main id="conteudo" className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <footer className="px-4 py-6 text-center text-xs text-muted-foreground">
        <Link href="/privacidade" className="underline-offset-4 hover:underline">
          Política de Privacidade
        </Link>
      </footer>
    </div>
  );
}
