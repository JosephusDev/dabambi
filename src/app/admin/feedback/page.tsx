import { Star } from "lucide-react";
import { PageTitle } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { formatDate } from "@/lib/format";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listFeedback } from "@/server/services/feedback";

export const metadata = { title: "Feedback" };

/** Estrelas com texto equivalente (a nota não depende só da cor nem do ícone). */
function Estrelas({ nota }: { nota: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${nota} de 5`} role="img">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={i <= nota ? "size-4 fill-primary text-primary" : "size-4 text-muted-foreground/40"}
          aria-hidden
        />
      ))}
    </span>
  );
}

export default async function FeedbackPage() {
  await requireRole("admin");
  const { lista, media, total, porConsultor } = await listFeedback(db);

  return (
    <>
      <PageTitle title="Feedback dos clientes" description="Avaliações feitas depois das reuniões concluídas." />
      <div className="grid gap-4 sm:grid-cols-[240px_1fr]">
        <Card>
          <CardHeader>
            <CardDescription>Média geral</CardDescription>
            <CardTitle className="text-4xl font-bold tabular-nums">
              {media ? media.toLocaleString("pt-AO", { maximumFractionDigits: 2 }) : "—"}
              <span className="text-lg font-normal text-muted-foreground"> / 5</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{total} avaliação(ões)</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Por consultor</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {porConsultor.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ainda sem avaliações.</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {porConsultor.map((c) => (
                  <li
                    key={c.consultor}
                    className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{c.consultor}</span>
                    <span className="tabular-nums">
                      {c.media.toLocaleString("pt-AO", { maximumFractionDigits: 1 })} / 5 · {c.total}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        {lista.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Sem avaliações</EmptyTitle>
              <EmptyDescription>
                Quando um consultor concluir uma reunião, o cliente pode avaliá-la em “As minhas marcações”.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid gap-3">
            {lista.map((f) => (
              <li key={f.id} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Estrelas nota={f.nota} />
                  <span className="text-sm text-muted-foreground">{formatDate(f.criadoEm)}</span>
                </div>
                {f.comentario ? <p className="mt-2">“{f.comentario}”</p> : null}
                <p className="mt-2 text-sm text-muted-foreground">
                  {f.empresa ?? f.cliente} · {f.servico} com {f.consultor} ({formatDate(f.inicio)})
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
