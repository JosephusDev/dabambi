import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CabecalhoRolagem, Surgir } from "@/components/public/motion";

/** `.site` aplica a paleta e a tipografia do site público (globals.css). */
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="site flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <main id="conteudo" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <Surgir />
      <CabecalhoRolagem />
    </div>
  );
}
