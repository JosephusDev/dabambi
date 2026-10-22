import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Documentos" };

export default function DocumentosPage() {
  return (
    <ComingSoon
      title="Documentos"
      iteracao={3}
      descricao="Envio e descarga segura de documentos (PDF, DOCX, XLSX, JPG, PNG até 10 MB)."
    />
  );
}
