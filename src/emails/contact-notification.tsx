import { Text } from "@react-email/components";
import { EmailButton, EmailLayout } from "./email-layout";

type Props = {
  nome: string;
  email: string;
  telefone?: string | null;
  mensagem: string;
  url: string;
};

/** Aviso ao administrador de um novo pedido de contacto feito no site. */
export function ContactNotificationEmail({ nome, email, telefone, mensagem, url }: Props) {
  return (
    <EmailLayout preview={`Novo pedido de contacto de ${nome}`}>
      <Text style={{ fontWeight: 700 }}>Novo pedido de contacto recebido no site.</Text>
      <Text>
        <strong>Nome:</strong> {nome}
        <br />
        <strong>E-mail:</strong> {email}
        <br />
        <strong>Telefone:</strong> {telefone || "—"}
      </Text>
      <Text style={{ whiteSpace: "pre-wrap", backgroundColor: "#f5f5f5", padding: 12, borderRadius: 8 }}>
        {mensagem}
      </Text>
      <EmailButton href={url}>Ver pedidos de contacto</EmailButton>
    </EmailLayout>
  );
}
