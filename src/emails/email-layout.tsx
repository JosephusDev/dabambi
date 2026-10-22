/**
 * Moldura comum dos e-mails (React Email). Estilos inline, porque muitos
 * clientes de correio ignoram CSS externo.
 */
import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

const NAVY = "#14213D";
const GOLD = "#E0981A";

export function EmailLayout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html lang="pt-AO">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#f5f5f5", fontFamily: "Arial, Helvetica, sans-serif", margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: "24px auto", backgroundColor: "#ffffff", borderRadius: 10 }}>
          <Section style={{ backgroundColor: NAVY, padding: "20px 28px", borderRadius: "10px 10px 0 0" }}>
            <Text style={{ color: "#ffffff", fontSize: 18, fontWeight: 700, margin: 0 }}>
              <span style={{ color: GOLD }}>■</span> Dabambi Consultoria
            </Text>
          </Section>
          <Section style={{ padding: "24px 28px", color: "#171717", fontSize: 15, lineHeight: "24px" }}>
            {children}
          </Section>
          <Hr style={{ borderColor: "#e5e5e5", margin: 0 }} />
          <Section style={{ padding: "16px 28px" }}>
            <Text style={{ color: "#525252", fontSize: 12, lineHeight: "18px", margin: 0 }}>
              Dabambi Consultoria · Uíge, Angola. Recebeu este e-mail porque tem uma conta ou contactou-nos. Os seus
              dados são tratados nos termos da Lei n.º 22/11 (Protecção de Dados Pessoais).
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/** Botão de acção com contraste AA (texto escuro sobre o dourado). */
export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      style={{
        display: "inline-block",
        backgroundColor: GOLD,
        color: "#1C1206",
        padding: "12px 20px",
        borderRadius: 8,
        fontWeight: 700,
        textDecoration: "none",
      }}
    >
      {children}
    </a>
  );
}
