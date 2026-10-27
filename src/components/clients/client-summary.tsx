/**
 * Cartão-resumo da ficha do cliente (Server Component).
 */
import { Building2, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { TIPO_CLIENTE_LABEL } from "@/lib/labels";
import type { getClientDetail } from "@/server/services/clients";

type Ficha = NonNullable<Awaited<ReturnType<typeof getClientDetail>>>["ficha"];

export function ClientSummary({ ficha }: { ficha: Ficha }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg">{ficha.nomeEmpresa ?? ficha.nome}</h2>
          <Badge variant="outline">{TIPO_CLIENTE_LABEL[ficha.tipo]}</Badge>
          {ficha.banido ? <Badge variant="destructive">Conta desactivada</Badge> : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
        {ficha.nomeEmpresa ? (
          <p className="flex gap-2">
            <Building2 className="size-4 text-brand-blue" aria-hidden /> Contacto: {ficha.nome}
          </p>
        ) : null}
        <p className="flex gap-2">
          <Mail className="size-4 text-brand-blue" aria-hidden />
          <a href={`mailto:${ficha.email}`} className="hover:underline">
            {ficha.email}
          </a>
        </p>
        <p className="flex gap-2">
          <Phone className="size-4 text-brand-blue" aria-hidden />
          {ficha.telefone ? (
            <a href={`tel:${ficha.telefone}`} className="hover:underline">
              {ficha.telefone}
            </a>
          ) : (
            "—"
          )}
        </p>
        <p className="flex gap-2">
          <MapPin className="size-4 text-brand-blue" aria-hidden />
          {[ficha.endereco, ficha.provincia].filter(Boolean).join(", ") || "—"}
        </p>
        <p className="flex gap-2">
          <ShieldCheck className="size-4 text-brand-blue" aria-hidden />
          NIF {ficha.nif ?? "—"} · consentimento em {formatDate(ficha.consentimentoEm)}
        </p>
      </CardContent>
    </Card>
  );
}
