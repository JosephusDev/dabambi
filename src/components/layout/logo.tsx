/**
 * Logótipo (ficheiro substituível em /public/logo.svg) + nome em texto.
 * O nome fica em HTML (e não dentro do SVG) para se adaptar ao modo claro/escuro.
 */
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  href = "/",
  showName = true,
}: {
  className?: string;
  href?: string;
  showName?: boolean;
}) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 rounded-md font-semibold", className)}>
      {/* SVG não precisa de optimização; `loading="eager"` porque aparece acima da dobra. */}
      <Image src="/logo.svg" alt="" width={32} height={32} unoptimized loading="eager" />
      {showName ? (
        <span className="leading-tight">
          Dabambi <span className="font-normal opacity-80">Consultoria</span>
        </span>
      ) : (
        <span className="sr-only">Dabambi Consultoria — início</span>
      )}
    </Link>
  );
}
