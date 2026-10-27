"use client";

/**
 * Tabela de utilizadores com acções por linha: mudar perfil, redefinir palavra-passe
 * e activar/desactivar. O utilizador actual não pode agir sobre a própria conta.
 */
import { KeyRound, MoreHorizontal, Power, UserCog } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { type DataColumn, DataTable } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { formatDate } from "@/lib/format";
import { isRole, ROLE_LABEL, ROLES, type Role } from "@/lib/roles";
import { resetPasswordAction, setActiveAction, setRoleAction } from "@/server/actions/management";

export type UtilizadorLinha = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  perfil: string;
  banido: boolean;
  criadoEm: Date;
};

type Dialogo = { tipo: "perfil" | "password"; user: UtilizadorLinha } | null;

const TOM_PERFIL: Record<Role, string> = {
  admin: "border-transparent bg-navy text-navy-foreground",
  consultor: "border-transparent bg-info text-info-foreground",
  cliente: "border-transparent bg-muted text-foreground/80",
};

export function UsersTable({ data, actualId }: { data: UtilizadorLinha[]; actualId: string }) {
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [pending, startTransition] = useTransition();

  function alternarActivo(u: UtilizadorLinha) {
    startTransition(async () => {
      const r = await setActiveAction({ userId: u.id, activo: u.banido });
      if (r.ok) toast.success(r.data.activo ? `Conta de ${u.nome} activada.` : `Conta de ${u.nome} desactivada.`);
      else toast.error(r.error);
    });
  }

  const columns: DataColumn<UtilizadorLinha>[] = [
    {
      id: "nome",
      header: "Utilizador",
      cell: ({ row }) => (
        <span>
          <span className="block font-medium">
            {row.original.nome}
            {row.original.id === actualId ? <span className="ml-1 text-xs text-muted-foreground">(você)</span> : null}
          </span>
          <span className="block text-sm text-muted-foreground">{row.original.email}</span>
        </span>
      ),
    },
    {
      id: "perfil",
      header: "Perfil",
      cell: ({ row }) => {
        const p = row.original.perfil;
        return isRole(p) ? (
          <Badge className={TOM_PERFIL[p]}>{ROLE_LABEL[p]}</Badge>
        ) : (
          <Badge variant="outline">{p}</Badge>
        );
      },
    },
    {
      id: "estado",
      header: "Estado",
      cell: ({ row }) =>
        row.original.banido ? (
          <Badge variant="destructive">Desactivada</Badge>
        ) : (
          <Badge className="border-transparent bg-success text-success-foreground">Activa</Badge>
        ),
    },
    { id: "criado", header: "Criada em", cell: ({ row }) => formatDate(row.original.criadoEm) },
    {
      id: "accoes",
      header: () => <span className="sr-only">Acções</span>,
      cell: ({ row }) => {
        const u = row.original;
        if (u.id === actualId) return null;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Acções para ${u.nome}`} disabled={pending}>
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>{u.nome}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setDialogo({ tipo: "perfil", user: u })}>
                <UserCog aria-hidden /> Alterar perfil
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setDialogo({ tipo: "password", user: u })}>
                <KeyRound aria-hidden /> Redefinir palavra-passe
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => alternarActivo(u)}
                className={u.banido ? undefined : "text-destructive focus:text-destructive"}
              >
                <Power aria-hidden /> {u.banido ? "Activar conta" : "Desactivar conta"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        getRowId={(u) => u.id}
        vazio={{ titulo: "Nenhum utilizador encontrado", descricao: "Ajuste a pesquisa ou o filtro de perfil." }}
      />
      {dialogo?.tipo === "perfil" ? <RoleDialog user={dialogo.user} onClose={() => setDialogo(null)} /> : null}
      {dialogo?.tipo === "password" ? <PasswordDialog user={dialogo.user} onClose={() => setDialogo(null)} /> : null}
    </>
  );
}

function RoleDialog({ user, onClose }: { user: UtilizadorLinha; onClose: () => void }) {
  const [perfil, setPerfil] = useState<Role>(isRole(user.perfil) ? user.perfil : "cliente");
  const [consentimento, setConsentimento] = useState(false);
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      const r = await setRoleAction({ userId: user.id, perfil, consentimento });
      if (r.ok) {
        toast.success(r.message ?? "Perfil alterado.");
        onClose();
      } else toast.error(r.error);
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alterar perfil</DialogTitle>
          <DialogDescription>
            {user.nome} — o novo perfil aplica-se no próximo pedido (a sessão actual pode demorar até 5 min a
            actualizar).
          </DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="novo-perfil">Perfil</FieldLabel>
          <Select value={perfil} onValueChange={(v) => isRole(v) && setPerfil(v)}>
            <SelectTrigger id="novo-perfil">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {ROLE_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {perfil === "cliente" && user.perfil !== "cliente" ? (
          <Field orientation="horizontal">
            <Checkbox
              id="consent-perfil"
              checked={consentimento}
              onCheckedChange={(v) => setConsentimento(v === true)}
            />
            <FieldLabel htmlFor="consent-perfil" className="font-normal">
              A pessoa autorizou o tratamento dos seus dados como cliente (Lei n.º 22/11).
            </FieldLabel>
          </Field>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={pending || perfil === user.perfil}>
            {pending ? <Spinner aria-hidden /> : null} Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PasswordDialog({ user, onClose }: { user: UtilizadorLinha; onClose: () => void }) {
  const [palavraPasse, setPalavraPasse] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function guardar() {
    setErro(null);
    startTransition(async () => {
      const r = await resetPasswordAction({ userId: user.id, palavraPasse });
      if (r.ok) {
        toast.success(r.message ?? "Palavra-passe redefinida.");
        onClose();
      } else {
        setErro(r.fieldErrors?.palavraPasse?.[0] ?? r.error);
      }
    });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir palavra-passe</DialogTitle>
          <DialogDescription>
            {user.nome} ({user.email}). Comunique a nova palavra-passe pessoalmente ou por telefone.
          </DialogDescription>
        </DialogHeader>
        <Field data-invalid={Boolean(erro)}>
          <FieldLabel htmlFor="nova-pp">Nova palavra-passe</FieldLabel>
          <Input
            id="nova-pp"
            value={palavraPasse}
            onChange={(e) => setPalavraPasse(e.target.value)}
            autoComplete="off"
            aria-invalid={Boolean(erro)}
            aria-describedby="nova-pp-desc"
          />
          <FieldDescription id="nova-pp-desc">{erro ?? "Mín. 8 caracteres, com letras e algarismos."}</FieldDescription>
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={pending || palavraPasse.length < 8}>
            {pending ? <Spinner aria-hidden /> : null} Redefinir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
