/**
 * Logótipo oficial (public/brand). Duas versões, geradas a partir de public/logotipo.jpeg:
 *  - logo-dabambi.png: azul + amarelo, para fundos claros;
 *  - logo-dabambi-claro.png: branco + amarelo, para fundos escuros.
 * `tone="auto"` alterna entre as duas consoante o modo claro/escuro.
 */
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LARGURA = 600;
const ALTURA = 261;

type Props = {
  className?: string;
  href?: string;
  /** auto: segue o tema · light: sempre a versão clara (fundos escuros). */
  tone?: "auto" | "light";
  /** Altura em píxeis (a largura acompanha a proporção). */
  height?: number;
  /** Carregar já (acima da dobra). */
  eager?: boolean;
};

export function Logo({ className, href = "/", tone = "auto", height = 40, eager = false }: Props) {
  const width = Math.round((height * LARGURA) / ALTURA);
  const comum = { width, height, loading: eager ? "eager" : "lazy" } as const;
  const alt = "Dabambi Consultoria Empresarial";

  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center rounded-md", className)}>
      {tone === "light" ? (
        <Image src="/brand/logo-dabambi-claro.png" alt={alt} {...comum} />
      ) : (
        <>
          <Image src="/brand/logo-dabambi.png" alt={alt} {...comum} className="dark:hidden" />
          <Image src="/brand/logo-dabambi-claro.png" alt="" aria-hidden {...comum} className="hidden dark:block" />
        </>
      )}
    </Link>
  );
}
