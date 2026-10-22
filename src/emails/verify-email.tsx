import { Text } from "@react-email/components";
import { EmailButton, EmailLayout } from "./email-layout";

export function VerifyEmail({ nome, url }: { nome: string; url: string }) {
  return (
    <EmailLayout preview="Confirme o seu endereço de correio electrónico">
      <Text>Olá, {nome}.</Text>
      <Text>
        Obrigado por se registar na área do cliente da Dabambi Consultoria. Para activar a conta, confirme o seu
        endereço de correio electrónico:
      </Text>
      <EmailButton href={url}>Confirmar endereço</EmailButton>
      <Text style={{ color: "#525252", fontSize: 13 }}>
        Se não criou esta conta, ignore este e-mail. O link expira dentro de 1 hora.
      </Text>
    </EmailLayout>
  );
}
