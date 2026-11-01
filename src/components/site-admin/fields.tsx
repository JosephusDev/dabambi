"use client";

/**
 * Campos da gestão do site: listas (um item por linha), escolha de imagem da biblioteca e envio
 * de imagens. As imagens são reduzidas e convertidas para WebP no servidor.
 */
import { ImageIcon, ImagePlus, RotateCcw, Upload } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { mediaUrl } from "@/lib/validations/site-content";
import { enviarImagemAction } from "@/server/actions/site";

export type ImagemBiblioteca = { id: string; nome: string; largura: number; altura: number; tamanho: number };

const TAMANHO_MAX = 4 * 1024 * 1024;
const TIPOS_ACEITES = "image/jpeg,image/png,image/webp";

/** Lista de textos editada numa caixa de texto, um item por linha. */
export function FormLista<T extends FieldValues>({
  control,
  name,
  label,
  description,
  rows = 4,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: string;
  rows?: number;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `campo-${name}`;
        const descId = `${id}-desc`;
        const errId = fieldState.error ? `${id}-erro` : undefined;
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Textarea
              id={id}
              name={field.name}
              rows={rows}
              ref={field.ref}
              onBlur={field.onBlur}
              // As linhas vazias só são retiradas ao guardar, para se poder carregar em Enter normalmente.
              value={((field.value as string[] | undefined) ?? []).join("\n")}
              onChange={(e) => field.onChange(e.target.value.split("\n"))}
              aria-invalid={fieldState.invalid}
              aria-describedby={[descId, errId].filter(Boolean).join(" ")}
            />
            <FieldDescription id={descId}>{description ?? "Um item por linha."}</FieldDescription>
            {fieldState.error ? <FieldError id={errId} errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}

/** Envia uma imagem para a biblioteca; devolve o id (ou null se falhar). */
function useEnviarImagem() {
  const [pending, startTransition] = useTransition();
  const enviar = (ficheiro: File, depois?: (id: string) => void) => {
    if (ficheiro.size > TAMANHO_MAX) {
      toast.error("A imagem não pode ter mais de 4 MB.");
      return;
    }
    const fd = new FormData();
    fd.set("ficheiro", ficheiro);
    startTransition(async () => {
      const r = await enviarImagemAction(fd);
      if (r.ok) {
        toast.success(r.message ?? "Imagem adicionada.");
        depois?.(r.data.id);
      } else toast.error(r.error);
    });
  };
  return { pending, enviar };
}

/** Botão "Enviar imagem" (JPG, PNG ou WebP até 4 MB). */
export function BotaoEnviarImagem({
  onEnviada,
  variant = "outline",
}: {
  onEnviada?: (id: string) => void;
  variant?: "outline" | "default";
}) {
  const input = useRef<HTMLInputElement>(null);
  const { pending, enviar } = useEnviarImagem();
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={TIPOS_ACEITES}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) enviar(f, onEnviada);
          e.target.value = "";
        }}
      />
      <Button type="button" variant={variant} disabled={pending} onClick={() => input.current?.click()}>
        {pending ? <Spinner aria-hidden /> : <Upload aria-hidden />} Enviar imagem
      </Button>
    </>
  );
}

/** Miniatura de uma imagem da biblioteca (ou da imagem de origem). */
export function Miniatura({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-lg border bg-muted ${className ?? "aspect-video"}`}>
      <Image src={src} alt={alt} fill sizes="240px" className="object-cover" />
    </span>
  );
}

/**
 * Escolha de imagem: mostra a actual, abre a biblioteca para escolher outra ou enviar uma nova,
 * e permite voltar à imagem de origem (valor null).
 */
export function FormImagem<T extends FieldValues>({
  control,
  name,
  label,
  description,
  imagens,
  origem,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
  description?: string;
  imagens: ImagemBiblioteca[];
  /** Imagem mostrada quando não há escolha (null = nenhuma). */
  origem: string | null;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const valor = (field.value as string | null | undefined) ?? null;
        return (
          <Field data-invalid={fieldState.invalid}>
            <p className="text-sm leading-snug font-medium">{label}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="w-full sm:w-56">
                {valor ? (
                  <Miniatura src={mediaUrl(valor)} alt={`${label}: imagem escolhida`} />
                ) : origem ? (
                  <Miniatura src={origem} alt={`${label}: imagem de origem`} />
                ) : (
                  <span className="flex aspect-video items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                    Sem imagem
                  </span>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {valor ? "Imagem da biblioteca" : origem ? "Imagem de origem do site" : "Nenhuma imagem"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <EscolherImagem
                  imagens={imagens}
                  atual={valor}
                  titulo={label}
                  onEscolher={(id) => field.onChange(id)}
                />
                {valor ? (
                  <Button type="button" variant="ghost" onClick={() => field.onChange(null)}>
                    <RotateCcw aria-hidden /> {origem ? "Usar a de origem" : "Remover"}
                  </Button>
                ) : null}
              </div>
            </div>
            {description ? <FieldDescription>{description}</FieldDescription> : null}
            {fieldState.error ? <FieldError errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}

function EscolherImagem({
  imagens,
  atual,
  titulo,
  onEscolher,
}: {
  imagens: ImagemBiblioteca[];
  atual: string | null;
  titulo: string;
  onEscolher: (id: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [selecionada, setSelecionada] = useState<string | null>(atual);

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        setAberto(v);
        if (v) setSelecionada(atual);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <ImagePlus aria-hidden /> Escolher imagem
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>
            Escolha uma imagem da biblioteca ou envie uma nova (JPG, PNG ou WebP até 4 MB).
          </DialogDescription>
        </DialogHeader>
        {imagens.length === 0 ? (
          <p className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-sm text-muted-foreground">
            <ImageIcon className="size-6" aria-hidden />A biblioteca ainda não tem imagens.
          </p>
        ) : (
          <ul
            role="listbox"
            aria-label="Imagens da biblioteca"
            className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3"
          >
            {imagens.map((img) => (
              <li key={img.id} role="option" aria-selected={selecionada === img.id}>
                <button
                  type="button"
                  onClick={() => setSelecionada(img.id)}
                  onDoubleClick={() => {
                    onEscolher(img.id);
                    setAberto(false);
                  }}
                  className={`w-full rounded-xl p-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                    selecionada === img.id ? "ring-2 ring-primary" : "hover:bg-muted"
                  }`}
                >
                  <Miniatura src={mediaUrl(img.id)} alt="" />
                  <span className="mt-1 block truncate text-xs">{img.nome}</span>
                  <span className="block text-xs text-muted-foreground">
                    {img.largura}×{img.altura}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter className="gap-2 sm:justify-between">
          <BotaoEnviarImagem
            onEnviada={(id) => {
              onEscolher(id);
              setAberto(false);
            }}
          />
          <Button
            type="button"
            disabled={!selecionada}
            onClick={() => {
              if (selecionada) onEscolher(selecionada);
              setAberto(false);
            }}
          >
            Usar esta imagem
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
