"use client";

/**
 * Assistente de marcação (RF05): serviço → consultor → data → horário → confirmação.
 * Cada passo só fica disponível quando o anterior está escolhido. O servidor volta a validar
 * tudo ao gravar (o horário pode ter sido ocupado entretanto por outra pessoa).
 */
import { ArrowLeft, ArrowRight, CalendarCheck, Check, Clock, MapPin, Video } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatKz, formatLongDate, formatTime, initials } from "@/lib/format";
import { MODALIDADE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { createAppointmentAction, getSlotsAction, getWorkingDaysAction } from "@/server/actions/scheduling";
import type { Modalidade } from "@/server/db/schema/enums";
import { DayChooser, SlotGrid, useHorarios } from "./slot-picker";

type Servico = {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  precoReferencia: string;
  duracaoMin: number;
};
type Consultor = { id: string; nome: string; especialidade: string };

const PASSOS = ["Serviço", "Consultor", "Data", "Horário", "Confirmação"] as const;

export function BookingWizard({
  servicos,
  consultores,
  servicoInicial,
}: {
  servicos: Servico[];
  consultores: Consultor[];
  servicoInicial?: string;
}) {
  const inicial = servicos.find((s) => s.slug === servicoInicial);
  const [passo, setPasso] = useState(inicial ? 1 : 0);
  const [servicoId, setServicoId] = useState<string | null>(inicial?.id ?? null);
  const [consultorId, setConsultorId] = useState<string | null>(null);
  const [diasSemana, setDiasSemana] = useState<number[] | undefined>(undefined);
  const [horario, setHorario] = useState<{ inicio: string; fim: string } | null>(null);
  const [modalidade, setModalidade] = useState<Modalidade>("presencial");
  const [observacoes, setObservacoes] = useState("");
  const [concluida, setConcluida] = useState<{ inicio: string; linkVideo: string | null } | null>(null);
  const [submitting, startSubmit] = useTransition();

  const servico = servicos.find((s) => s.id === servicoId);
  const consultor = consultores.find((c) => c.id === consultorId);

  const fetchHorarios = useCallback(
    (dia: string) => getSlotsAction({ serviceId: servicoId, consultantId: consultorId, dia }),
    [servicoId, consultorId],
  );
  const { dia, resposta, erro, pending, carregar } = useHorarios(fetchHorarios);

  // Ao escolher o consultor, carrega os dias da semana em que ele atende.
  useEffect(() => {
    if (!consultorId) return;
    let activo = true;
    getWorkingDaysAction({ consultantId: consultorId }).then((r) => {
      if (activo) setDiasSemana(r.ok ? r.data : []);
    });
    return () => {
      activo = false;
    };
  }, [consultorId]);

  function escolherDia(novoDia: string) {
    setHorario(null);
    carregar(novoDia);
    setPasso(3);
  }

  function confirmar() {
    if (!servicoId || !consultorId || !horario) return;
    startSubmit(async () => {
      const r = await createAppointmentAction({
        serviceId: servicoId,
        consultantId: consultorId,
        inicio: horario.inicio,
        modalidade,
        observacoes: observacoes || undefined,
      });
      if (r.ok) {
        toast.success(r.message ?? "Marcação registada.");
        setConcluida({ inicio: r.data.inicio, linkVideo: r.data.linkVideo });
        return;
      }
      toast.error(r.error);
      // O horário foi ocupado entretanto: volta à escolha do horário com a lista actualizada.
      setHorario(null);
      if (dia) carregar(dia);
      setPasso(3);
    });
  }

  if (concluida && servico && consultor) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-success text-success-foreground">
            <CalendarCheck className="size-7" aria-hidden />
          </span>
          <h2 className="text-2xl font-bold">Marcação registada!</h2>
          <p className="max-w-sm text-muted-foreground">
            {servico.nome} com {consultor.nome}, {formatDateTime(concluida.inicio)}. O pedido fica{" "}
            <strong>pendente</strong> até o consultor o confirmar — verá o aviso no seu painel.
          </p>
          {concluida.linkVideo ? (
            <p className="text-sm">
              Link da videochamada:{" "}
              <a
                href={concluida.linkVideo}
                target="_blank"
                rel="noopener"
                className="font-medium text-brand-blue underline"
              >
                {concluida.linkVideo}
              </a>
            </p>
          ) : null}
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/cliente/marcacoes">Ver as minhas marcações</Link>
            </Button>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Fazer outra marcação
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const podeAvancar = [Boolean(servicoId), Boolean(consultorId), Boolean(dia), Boolean(horario), true][passo];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        {/* Indicador de progresso */}
        <ol className="mb-6 flex gap-1 overflow-x-auto" aria-label="Passos da marcação">
          {PASSOS.map((nome, i) => {
            const acessivel = i <= passo || (i === passo + 1 && podeAvancar);
            return (
              <li key={nome} className="flex-1">
                <button
                  type="button"
                  disabled={!acessivel || i > passo}
                  onClick={() => setPasso(i)}
                  aria-current={i === passo ? "step" : undefined}
                  className="group flex w-full flex-col gap-1.5 text-left disabled:cursor-default"
                >
                  <span
                    className={cn(
                      "h-1.5 rounded-full",
                      i < passo ? "bg-brand-blue" : i === passo ? "bg-primary" : "bg-muted",
                    )}
                  />
                  <span
                    className={cn("text-xs whitespace-nowrap", i === passo ? "font-semibold" : "text-muted-foreground")}
                  >
                    {i + 1}. {nome}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <Card>
          <CardContent className="p-4 sm:p-6">
            {passo === 0 ? (
              <Passo titulo="Que serviço pretende?">
                <RadioGroup
                  value={servicoId ?? ""}
                  onValueChange={(v) => {
                    setServicoId(v);
                    setHorario(null);
                  }}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {servicos.map((s) => (
                    <OpcaoCartao key={s.id} id={`servico-${s.id}`} value={s.id} activo={servicoId === s.id}>
                      <span className="font-medium">{s.nome}</span>
                      <span className="mt-1 flex gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" aria-hidden /> {s.duracaoMin} min
                        </span>
                        <span>desde {formatKz(s.precoReferencia)}</span>
                      </span>
                    </OpcaoCartao>
                  ))}
                </RadioGroup>
              </Passo>
            ) : null}

            {passo === 1 ? (
              <Passo titulo="Com que consultor?">
                {consultores.length === 0 ? (
                  <p className="text-sm text-muted-foreground">De momento não há consultores com agenda aberta.</p>
                ) : (
                  <RadioGroup
                    value={consultorId ?? ""}
                    onValueChange={(v) => {
                      setConsultorId(v);
                      setDiasSemana(undefined);
                      setHorario(null);
                    }}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    {consultores.map((c) => (
                      <OpcaoCartao key={c.id} id={`consultor-${c.id}`} value={c.id} activo={consultorId === c.id}>
                        <span className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback className="bg-brand-blue-soft text-brand-blue">
                              {initials(c.nome)}
                            </AvatarFallback>
                          </Avatar>
                          <span>
                            <span className="block font-medium">{c.nome}</span>
                            <span className="text-xs text-muted-foreground">{c.especialidade}</span>
                          </span>
                        </span>
                      </OpcaoCartao>
                    ))}
                  </RadioGroup>
                )}
              </Passo>
            ) : null}

            {passo === 2 ? (
              <Passo titulo="Escolha o dia" descricao="Os dias sem atendimento deste consultor estão desactivados.">
                {diasSemana === undefined ? (
                  <Spinner aria-label="A carregar a agenda" />
                ) : (
                  <DayChooser dia={dia} onSelect={escolherDia} diasDaSemana={diasSemana} />
                )}
              </Passo>
            ) : null}

            {passo === 3 ? (
              <Passo titulo="Escolha o horário">
                <SlotGrid
                  dia={dia}
                  resposta={resposta}
                  pending={pending}
                  erro={erro}
                  value={horario?.inicio ?? null}
                  onChange={setHorario}
                  onIrParaData={escolherDia}
                />
              </Passo>
            ) : null}

            {passo === 4 && servico && consultor && horario ? (
              <Passo titulo="Confirme a marcação">
                <Field>
                  <FieldLabel>Modalidade</FieldLabel>
                  <RadioGroup
                    value={modalidade}
                    onValueChange={(v) => setModalidade(v as Modalidade)}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    <OpcaoCartao id="mod-presencial" value="presencial" activo={modalidade === "presencial"}>
                      <span className="flex items-center gap-2 font-medium">
                        <MapPin className="size-4 text-brand-blue" aria-hidden /> Presencial
                      </span>
                      <span className="text-xs text-muted-foreground">No escritório, ao lado do Banco Sol</span>
                    </OpcaoCartao>
                    <OpcaoCartao id="mod-video" value="videoconferencia" activo={modalidade === "videoconferencia"}>
                      <span className="flex items-center gap-2 font-medium">
                        <Video className="size-4 text-brand-blue" aria-hidden /> Videochamada
                      </span>
                      <span className="text-xs text-muted-foreground">Recebe o link logo após marcar</span>
                    </OpcaoCartao>
                  </RadioGroup>
                </Field>
                <Field className="mt-5">
                  <FieldLabel htmlFor="observacoes">Observações (opcional)</FieldLabel>
                  <Textarea
                    id="observacoes"
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    placeholder="Ex.: quero saber que documentos preciso para legalizar a minha cantina."
                  />
                  <FieldDescription>Ajuda o consultor a preparar a reunião.</FieldDescription>
                </Field>
              </Passo>
            ) : null}

            <div className="mt-6 flex justify-between gap-3 border-t pt-4">
              <Button
                variant="ghost"
                onClick={() => setPasso((p) => Math.max(0, p - 1))}
                disabled={passo === 0 || submitting}
              >
                <ArrowLeft aria-hidden /> Voltar
              </Button>
              {passo < 4 ? (
                <Button onClick={() => setPasso((p) => p + 1)} disabled={!podeAvancar}>
                  Continuar <ArrowRight aria-hidden />
                </Button>
              ) : (
                <Button onClick={confirmar} disabled={submitting || !horario}>
                  {submitting ? <Spinner aria-hidden /> : <Check aria-hidden />}
                  {submitting ? "A marcar…" : "Confirmar marcação"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resumo sempre visível (no telemóvel fica por baixo) */}
      <aside aria-label="Resumo da marcação">
        <Card className="lg:sticky lg:top-20">
          <CardContent className="space-y-4 p-5 text-sm">
            <h2 className="font-semibold">Resumo</h2>
            <Resumo rotulo="Serviço" valor={servico?.nome} />
            <Resumo rotulo="Consultor" valor={consultor?.nome} />
            <Resumo rotulo="Data" valor={dia ? formatLongDate(`${dia}T12:00:00Z`) : undefined} />
            <Resumo
              rotulo="Horário"
              valor={horario ? `${formatTime(horario.inicio)} – ${formatTime(horario.fim)}` : undefined}
            />
            <Resumo rotulo="Modalidade" valor={passo === 4 ? MODALIDADE_LABEL[modalidade] : undefined} />
            {servico ? (
              <p className="border-t pt-3 text-xs text-muted-foreground">
                Preço de referência: {formatKz(servico.precoReferencia)}. O valor final consta da proposta.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

function Passo({ titulo, descricao, children }: { titulo: string; descricao?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby="passo-titulo">
      <h2 id="passo-titulo" className="text-lg font-semibold">
        {titulo}
      </h2>
      {descricao ? <p className="mt-1 text-sm text-muted-foreground">{descricao}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function OpcaoCartao({
  id,
  value,
  activo,
  children,
}: {
  id: string;
  value: string;
  activo: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
        activo ? "border-primary bg-accent/60" : "hover:border-brand-blue/50 hover:bg-muted/50",
      )}
    >
      <RadioGroupItem id={id} value={value} className="mt-0.5" />
      <span className="flex flex-col">{children}</span>
    </label>
  );
}

function Resumo({ rotulo, valor }: { rotulo: string; valor?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className={cn("font-medium first-letter:uppercase", !valor && "text-muted-foreground")}>{valor ?? "—"}</p>
    </div>
  );
}
