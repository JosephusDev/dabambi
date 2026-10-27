"use client";

/**
 * Mensagens (RF10): lista de conversas + conversa aberta.
 * Actualização por polling leve a cada 25 s, pausado com o separador inactivo (sem WebSockets,
 * porque as funções serverless da Vercel não mantêm ligações abertas).
 * No telemóvel mostra a lista OU a conversa; no desktop, as duas lado a lado.
 */
import { ArrowLeft, MessageSquarePlus, Send } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { type ClienteOpcao, ClientPicker } from "@/components/clients/client-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { usePolling } from "@/hooks/use-polling";
import { formatDateTime, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  getMessagesAction,
  listConversationsAction,
  sendMessageAction,
  startConversationAction,
} from "@/server/actions/workflow";

const INTERVALO = 25_000;

type Conversa = {
  id: string;
  assunto: string;
  ultimaMensagemEm: string;
  cliente: string;
  empresa: string | null;
  consultor: string | null;
  naoLidas: number;
  ultima: string | null;
};
type Mensagem = { id: string; conteudo: string; criadoEm: string; senderId: string; remetente: string };

export function MessagesView({
  perfil,
  consultores = [],
}: {
  perfil: "cliente" | "consultor" | "admin";
  /** Só para o cliente: destinos possíveis de uma nova conversa. */
  consultores?: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const activa = params.get("c");
  const [conversas, setConversas] = useState<Conversa[] | null>(null);

  const carregarConversas = useCallback(async () => {
    const r = await listConversationsAction();
    if (r.ok) setConversas(r.data);
  }, []);
  usePolling(carregarConversas, INTERVALO, { imediato: true });

  const abrir = (id: string | null) => router.replace(id ? `${pathname}?c=${id}` : pathname, { scroll: false });
  const titulo = (c: Conversa) => (perfil === "cliente" ? (c.consultor ?? "Administração") : (c.empresa ?? c.cliente));

  return (
    <div className="grid h-[calc(100svh-12rem)] min-h-[480px] overflow-hidden rounded-xl border bg-card md:grid-cols-[320px_1fr]">
      <section aria-label="Conversas" className={cn("flex min-h-0 flex-col border-r", activa && "hidden md:flex")}>
        <div className="flex items-center justify-between gap-2 border-b p-3">
          <p className="font-semibold">Conversas</p>
          <NovaConversa
            perfil={perfil}
            consultores={consultores}
            onCriada={(id) => {
              void carregarConversas();
              abrir(id);
            }}
          />
        </div>
        {conversas === null ? (
          <div className="flex flex-1 items-center justify-center">
            <Spinner aria-label="A carregar" />
          </div>
        ) : conversas.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Ainda não há conversas. Comece uma nova.</p>
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {conversas.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => abrir(c.id)}
                  aria-current={activa === c.id ? "true" : undefined}
                  className={cn(
                    "flex w-full flex-col gap-0.5 border-b px-4 py-3 text-left transition-colors hover:bg-muted/60",
                    activa === c.id && "bg-brand-blue-soft",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("truncate text-sm", c.naoLidas > 0 ? "font-semibold" : "font-medium")}>
                      {titulo(c)}
                    </span>
                    {c.naoLidas > 0 ? (
                      <Badge
                        className="h-5 min-w-5 justify-center rounded-full px-1.5 tabular-nums"
                        aria-label={`${c.naoLidas} por ler`}
                      >
                        {c.naoLidas}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">{formatTime(c.ultimaMensagemEm)}</span>
                    )}
                  </span>
                  <span className="truncate text-xs font-medium text-foreground/80">{c.assunto}</span>
                  {c.ultima ? <span className="truncate text-xs text-muted-foreground">{c.ultima}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Conversa" className={cn("flex min-h-0 flex-col", !activa && "hidden md:flex")}>
        {activa ? (
          <Conversa key={activa} id={activa} onVoltar={() => abrir(null)} onEnviada={carregarConversas} />
        ) : (
          <Empty className="m-auto">
            <EmptyHeader>
              <EmptyTitle>Escolha uma conversa</EmptyTitle>
              <EmptyDescription>
                Ou comece uma nova para falar com {perfil === "cliente" ? "a equipa" : "um cliente"}.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  );
}

function Conversa({ id, onVoltar, onEnviada }: { id: string; onVoltar: () => void; onEnviada: () => void }) {
  const [assunto, setAssunto] = useState("");
  const [euId, setEuId] = useState("");
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [texto, setTexto] = useState("");
  const [pending, startTransition] = useTransition();
  const fimRef = useRef<HTMLDivElement>(null);
  const ultimaRef = useRef<string | undefined>(undefined);

  /** Junta mensagens novas sem duplicar (o polling pode devolver a mesma mensagem duas vezes). */
  const juntar = useCallback((novas: Mensagem[]) => {
    if (novas.length === 0) return;
    ultimaRef.current = novas[novas.length - 1]?.criadoEm ?? ultimaRef.current;
    setMensagens((actual) => {
      const vistos = new Set((actual ?? []).map((m) => m.id));
      return [...(actual ?? []), ...novas.filter((m) => !vistos.has(m.id))];
    });
  }, []);

  const carregar = useCallback(async () => {
    const r = await getMessagesAction({ conversationId: id, depoisDe: ultimaRef.current });
    if (!r.ok) return;
    setAssunto(r.data.assunto);
    setEuId(r.data.euId);
    if (ultimaRef.current === undefined) setMensagens([]);
    juntar(r.data.mensagens);
  }, [id, juntar]);

  usePolling(carregar, INTERVALO, { imediato: true });
  // Corpo entre chavetas: nos browsers recentes scrollIntoView devolve uma Promise, e o React
  // trataria esse valor como função de limpeza do efeito (erro "is not a function").
  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: "end" });
  }, [mensagens?.length]);

  function enviar() {
    const conteudo = texto.trim();
    if (!conteudo) return;
    startTransition(async () => {
      const r = await sendMessageAction({ conversationId: id, conteudo });
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      setTexto("");
      await carregar();
      onEnviada();
    });
  }

  return (
    <>
      <header className="flex items-center gap-2 border-b p-3">
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onVoltar} aria-label="Voltar às conversas">
          <ArrowLeft aria-hidden />
        </Button>
        <h2 className="truncate font-semibold">{assunto || "…"}</h2>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {mensagens === null ? (
          <div className="flex justify-center p-6">
            <Spinner aria-label="A carregar mensagens" />
          </div>
        ) : (
          mensagens.map((m) => {
            const minha = m.senderId === euId;
            return (
              <div key={m.id} className={cn("flex", minha ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2 text-sm sm:max-w-[70%]",
                    minha ? "rounded-br-sm bg-brand-blue-surface text-white" : "rounded-bl-sm bg-muted",
                  )}
                >
                  {!minha ? <p className="text-xs font-semibold opacity-80">{m.remetente}</p> : null}
                  <p className="whitespace-pre-wrap">{m.conteudo}</p>
                  <p className={cn("mt-1 text-right text-[11px]", minha ? "text-white/75" : "text-muted-foreground")}>
                    {formatDateTime(m.criadoEm)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={fimRef} />
      </div>
      <form
        className="flex items-end gap-2 border-t p-3"
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
      >
        <label htmlFor={`msg-${id}`} className="sr-only">
          Escrever mensagem
        </label>
        <Textarea
          id={`msg-${id}`}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) enviar();
          }}
          rows={2}
          maxLength={4000}
          placeholder="Escreva a sua mensagem… (Ctrl+Enter para enviar)"
          className="min-h-11 resize-none"
        />
        <Button type="submit" size="icon" disabled={pending || !texto.trim()} aria-label="Enviar mensagem">
          {pending ? <Spinner aria-hidden /> : <Send aria-hidden />}
        </Button>
      </form>
    </>
  );
}

function NovaConversa({
  perfil,
  consultores,
  onCriada,
}: {
  perfil: "cliente" | "consultor" | "admin";
  consultores: { id: string; nome: string }[];
  onCriada: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [assunto, setAssunto] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [destino, setDestino] = useState("administracao");
  const [cliente, setCliente] = useState<ClienteOpcao | null>(null);
  const [pending, startTransition] = useTransition();

  function criar(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const r = await startConversationAction({
        assunto,
        mensagem,
        consultantId: perfil === "cliente" && destino !== "administracao" ? destino : "",
        clientId: perfil !== "cliente" ? cliente?.id : undefined,
      });
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      setOpen(false);
      setAssunto("");
      setMensagem("");
      setCliente(null);
      onCriada(r.data.id);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <MessageSquarePlus aria-hidden /> Nova
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova conversa</DialogTitle>
          <DialogDescription>
            {perfil === "cliente" ? "Escolha com quem quer falar." : "Escolha o cliente com quem quer falar."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={criar}>
          <FieldGroup>
            {perfil === "cliente" ? (
              <Field>
                <FieldLabel htmlFor="conv-destino">Para</FieldLabel>
                <Select value={destino} onValueChange={setDestino}>
                  <SelectTrigger id="conv-destino">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="administracao">Administração</SelectItem>
                    {consultores.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            ) : (
              <Field>
                <FieldLabel htmlFor="conv-cliente">Cliente</FieldLabel>
                <ClientPicker id="conv-cliente" value={cliente} onChange={setCliente} />
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor="conv-assunto">Assunto</FieldLabel>
              <Input id="conv-assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={120} />
            </Field>
            <Field>
              <FieldLabel htmlFor="conv-mensagem">Mensagem</FieldLabel>
              <Textarea
                id="conv-mensagem"
                rows={4}
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                maxLength={4000}
              />
            </Field>
            <Button
              type="submit"
              disabled={pending || assunto.trim().length < 3 || !mensagem.trim() || (perfil !== "cliente" && !cliente)}
            >
              {pending ? <Spinner aria-hidden /> : null} Enviar
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
