/**
 * Gestão do site (administrador): textos, banner e papéis de fundo, equipa, contactos,
 * academia, software e biblioteca de imagens. Cada separador publica a sua secção.
 */
import { PageTitle } from "@/components/layout/app-shell";
import {
  AcademiaForm,
  AparenciaForm,
  ContactosForm,
  InicioForm,
  SobreForm,
  SoftwareForm,
} from "@/components/site-admin/section-forms";
import { BibliotecaImagens, EquipaEditor } from "@/components/site-admin/team-and-media";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { lerConteudoSite, listarEquipaAdmin, listarImagens } from "@/server/services/site-content";

export const metadata = { title: "Gestão do site" };

const SEPARADORES = [
  { value: "inicio", label: "Página inicial" },
  { value: "sobre", label: "Sobre" },
  { value: "equipa", label: "Equipa" },
  { value: "contactos", label: "Contactos e empresa" },
  { value: "academia", label: "Academia" },
  { value: "software", label: "Software" },
  { value: "imagens", label: "Imagens e fundos" },
] as const;

export default async function GestaoSitePage() {
  await requireRole("admin");
  // Lido directamente da BD (sem cache), para o formulário mostrar sempre o que está guardado.
  const [conteudo, imagens, equipa] = await Promise.all([
    lerConteudoSite(db),
    listarImagens(db),
    listarEquipaAdmin(db),
  ]);

  return (
    <>
      <PageTitle
        title="Gestão do site"
        description="Altere textos, imagens, equipa e contactos do site público. As alterações ficam visíveis logo que as publica."
      />
      <Tabs defaultValue="inicio" className="gap-6">
        {/* Em ecrãs estreitos os separadores deslizam na horizontal (sem alargar a página). */}
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <TabsList className="w-max">
            {SEPARADORES.map((s) => (
              <TabsTrigger key={s.value} value={s.value}>
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="inicio">
          <InicioForm valores={conteudo.inicio} imagens={imagens} />
        </TabsContent>
        <TabsContent value="sobre">
          <SobreForm valores={conteudo.sobre} imagens={imagens} />
        </TabsContent>
        <TabsContent value="equipa">
          <EquipaEditor equipa={equipa} imagens={imagens} />
        </TabsContent>
        <TabsContent value="contactos">
          <ContactosForm valores={conteudo.contactos} />
        </TabsContent>
        <TabsContent value="academia">
          <AcademiaForm valores={conteudo.academia} imagens={imagens} />
        </TabsContent>
        <TabsContent value="software">
          <SoftwareForm valores={conteudo.software} />
        </TabsContent>
        <TabsContent value="imagens" className="space-y-6">
          <AparenciaForm valores={conteudo.aparencia} imagens={imagens} />
          <BibliotecaImagens imagens={imagens} />
        </TabsContent>
      </Tabs>
    </>
  );
}
