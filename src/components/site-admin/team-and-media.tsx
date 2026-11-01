"use client";

/**
 * Separadores "Equipa" (perfil público de cada consultor) e "Imagens" (biblioteca).
 */
import { Trash2 } from "lucide-react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormCheckbox, FormInput, FormTextarea } from "@/components/forms/form-fields";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { mediaUrl, type PerfilPublicoInput } from "@/lib/validations/site-content";
import { apagarImagemAction, atualizarPerfilPublicoAction } from "@/server/actions/site";
import { BotaoEnviarImagem, FormImagem, type ImagemBiblioteca, Miniatura } from "./fields";

export type MembroEquipa = {
  id: string;
  nome: string;
  ativo: boolean;
  especialidade: string;
  bio: string | null;
  fotoId: string | null;
  mostrarNoSite: boolean;
  ordem: number;
};

// ───────────────────────── Equipa ─────────────────────────

export function EquipaEditor({ equipa, imagens }: { equipa: MembroEquipa[]; imagens: ImagemBiblioteca[] }) {
  if (equipa.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Ainda não há consultores. Crie-os em Utilizadores (perfil Consultor).
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        O nome vem da conta do consultor (Utilizadores). Os consultores desactivados nunca aparecem no site.
      </p>
      <ul className="space-y-6">
        {equipa.map((m) => (
          <li key={m.id}>
            <MembroForm membro={m} imagens={imagens} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function MembroForm({ membro, imagens }: { membro: MembroEquipa; imagens: ImagemBiblioteca[] }) {
  const [pending, startTransition] = useTransition();
  const form = useForm<PerfilPublicoInput>({
    defaultValues: {
      especialidade: membro.especialidade,
      bio: membro.bio ?? "",
      fotoId: membro.fotoId,
      mostrarNoSite: membro.mostrarNoSite,
      ordem: membro.ordem,
    },
  });
  const c = form.control;

  const onSubmit = form.handleSubmit((dados) =>
    startTransition(async () => {
      const r = await atualizarPerfilPublicoAction({ consultantId: membro.id, dados });
      if (r.ok) {
        toast.success(r.message ?? "Guardado.");
        form.reset(dados);
      } else {
        for (const [campo, msgs] of Object.entries(r.fieldErrors ?? {})) {
          form.setError(campo.replace(/^dados\./, "") as keyof PerfilPublicoInput, { message: msgs[0] });
        }
        toast.error(r.error);
      }
    }),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h2 className="text-base">{membro.nome}</h2>
          {!membro.ativo ? <Badge variant="secondary">Conta desactivada</Badge> : null}
        </CardTitle>
        <CardDescription>Perfil mostrado na página Equipa.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} noValidate aria-label={`Perfil público de ${membro.nome}`}>
          <FieldGroup>
            <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
              <FormInput control={c} name="especialidade" label="Especialidade" />
              <FormInput
                control={c}
                name="ordem"
                label="Ordem"
                type="number"
                min={0}
                max={999}
                description="Menor aparece primeiro."
              />
            </div>
            <FormTextarea control={c} name="bio" label="Apresentação" rows={3} />
            <FormImagem
              control={c}
              name="fotoId"
              label="Fotografia"
              description="De preferência quadrada (o site recorta-a em círculo)."
              imagens={imagens}
              origem={null}
            />
            <FormCheckbox control={c} name="mostrarNoSite" label="Mostrar na página Equipa" />
            <div>
              <Button type="submit" disabled={pending || !form.formState.isDirty}>
                {pending ? <Spinner aria-hidden /> : null} Publicar alterações
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

// ───────────────────────── Biblioteca ─────────────────────────

function tamanhoLegivel(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function BibliotecaImagens({ imagens }: { imagens: ImagemBiblioteca[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
        <div>
          <CardTitle>
            <h2 className="text-base">Biblioteca de imagens</h2>
          </CardTitle>
          <CardDescription>
            JPG, PNG ou WebP até 4 MB. As imagens são reduzidas (máx. 1920 px) e convertidas para WebP.
          </CardDescription>
        </div>
        <BotaoEnviarImagem variant="default" />
      </CardHeader>
      <CardContent>
        {imagens.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Ainda não há imagens. Envie a primeira.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {imagens.map((img) => (
              <li key={img.id} className="space-y-1">
                <a href={mediaUrl(img.id)} target="_blank" rel="noopener" className="block">
                  <Miniatura src={mediaUrl(img.id)} alt={img.nome} />
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{img.nome}</p>
                    <p className="text-xs text-muted-foreground">
                      {img.largura}×{img.altura} · {tamanhoLegivel(img.tamanho)}
                    </p>
                  </div>
                  <ApagarImagem id={img.id} nome={img.nome} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ApagarImagem({ id, nome }: { id: string; nome: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          aria-label={`Apagar ${nome}`}
          disabled={pending}
        >
          {pending ? <Spinner aria-hidden /> : <Trash2 aria-hidden />}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar a imagem?</AlertDialogTitle>
          <AlertDialogDescription>
            “{nome}” será apagada da biblioteca. Imagens em uso no site não podem ser apagadas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              startTransition(async () => {
                const r = await apagarImagemAction({ id });
                if (r.ok) toast.success(r.message ?? "Imagem apagada.");
                else toast.error(r.error);
              })
            }
          >
            Apagar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
