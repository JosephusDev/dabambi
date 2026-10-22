/**
 * Estado vazio para secções planeadas noutras iterações do projecto.
 */
import { Construction } from "lucide-react";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { PageTitle } from "./app-shell";

export function ComingSoon({ title, iteracao, descricao }: { title: string; iteracao: 2 | 3 | 4; descricao: string }) {
  return (
    <>
      <PageTitle title={title} />
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Construction aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Disponível na iteração {iteracao}</EmptyTitle>
          <EmptyDescription>{descricao}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </>
  );
}
