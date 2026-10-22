/**
 * Interface ÚNICA de envio de e-mail.
 *
 * Porquê: o resto da aplicação chama sempre `sendEmail()` e não sabe qual o fornecedor.
 * Em desenvolvimento os e-mails vão para o Mailpit (SMTP local, http://localhost:8025);
 * em produção vão pelo Resend. Muda-se apenas a variável EMAIL_PROVIDER.
 */
import "server-only";
import { render } from "@react-email/components";
import nodemailer, { type Transporter } from "nodemailer";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { env } from "@/env";

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  /** Template React Email. */
  react: ReactElement;
};

export type SendEmailResult = { ok: true; id?: string } | { ok: false; error: string };

/** Mascara o endereço nos logs (minimização de dados pessoais, Lei n.º 22/11). */
export function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 2)}***@${domain}`;
}

let smtpTransport: Transporter | null = null;
let resendClient: Resend | null = null;

export async function sendEmail({ to, subject, react }: SendEmailInput): Promise<SendEmailResult> {
  const recipients = Array.isArray(to) ? to : [to];
  const [html, text] = await Promise.all([render(react), render(react, { plainText: true })]);

  try {
    if (env.EMAIL_PROVIDER === "resend") {
      resendClient ??= new Resend(env.RESEND_API_KEY);
      const { data, error } = await resendClient.emails.send({
        from: env.EMAIL_FROM,
        to: recipients,
        subject,
        html,
        text,
      });
      if (error) throw new Error(error.message);
      return { ok: true, id: data?.id };
    }

    smtpTransport ??= nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: false,
    });
    const info = await smtpTransport.sendMail({ from: env.EMAIL_FROM, to: recipients, subject, html, text });
    return { ok: true, id: info.messageId };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error(`[email] Falha ao enviar "${subject}" para ${recipients.map(maskEmail).join(", ")}: ${message}`);
    return { ok: false, error: message };
  }
}
