import { Text } from "@react-email/components";
import { EmailButton, EmailLayout } from "./email-layout";

export function ResetPasswordEmail({ nome, url }: { nome: string; url: string }) {
  return (
    <EmailLayout preview="Redefinição da palavra-passe">
      <Text>Olá, {nome}.</Text>
      <Text>Recebemos um pedido para redefinir a palavra-passe da sua conta. Para escolher uma nova:</Text>
      <EmailButton href={url}>Redefinir palavra-passe</EmailButton>
      <Text style={{ color: "#525252", fontSize: 13 }}>
        Se não fez este pedido, ignore este e-mail — a sua palavra-passe actual continua válida. O link expira dentro de
        1 hora.
      </Text>
    </EmailLayout>
  );
}
