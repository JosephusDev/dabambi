import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";
import { site } from "@/lib/site";
import { getConteudoSite } from "@/server/site";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como a Dabambi Consultoria trata os seus dados pessoais, nos termos da Lei n.º 22/11 de Angola.",
};

export const revalidate = 3600;

export default async function PrivacidadePage() {
  const { contactos } = await getConteudoSite();
  return (
    <>
      <PageHeader
        eyebrow="Privacidade"
        title="Política de Privacidade"
        description="Última actualização: Outubro de 2026."
      />
      <article className="contentor max-w-3xl space-y-10 pt-[clamp(2.5rem,2rem+3vw,4.5rem)] pb-[clamp(4rem,3rem+5vw,8rem)] text-[1.05rem] leading-relaxed text-tinta-suave [&_h2]:texto-subtitulo [&_h2]:text-tinta [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-2 [&_ul]:mt-2">
        <section>
          <h2>1. Responsável pelo tratamento</h2>
          <p>
            {site.name}, com sede em {contactos.morada}. Contacto para questões de privacidade:{" "}
            <a className="text-azul underline underline-offset-4" href={`mailto:${contactos.email}`}>
              {contactos.email}
            </a>
            .
          </p>
        </section>
        <section>
          <h2>2. Enquadramento legal</h2>
          <p>
            Os dados pessoais são tratados nos termos da Lei n.º 22/11, de 17 de Junho (Lei da Protecção de Dados
            Pessoais), sob supervisão da Agência de Protecção de Dados (APD).
          </p>
        </section>
        <section>
          <h2>3. Dados que recolhemos</h2>
          <ul>
            <li>Identificação e contacto: nome, e-mail, telefone, NIF, empresa e morada.</li>
            <li>Dados de utilização do serviço: marcações, pedidos, propostas e mensagens.</li>
            <li>
              Dados técnicos mínimos de segurança (ex.: sessão e endereço IP, guardado de forma cifrada para limitar
              abusos).
            </li>
          </ul>
        </section>
        <section>
          <h2>4. Finalidades e fundamento</h2>
          <ul>
            <li>Prestar os serviços de consultoria contratados e gerir a sua área de cliente.</li>
            <li>Marcar reuniões e enviar notificações e lembretes sobre elas.</li>
            <li>Responder a pedidos de contacto.</li>
            <li>Cumprir obrigações legais, contabilísticas e fiscais.</li>
          </ul>
          <p>
            O tratamento assenta no seu <strong>consentimento</strong>, dado no registo ou no formulário de contacto (a
            data fica registada), e na execução do contrato de prestação de serviços.
          </p>
        </section>
        <section>
          <h2>5. Segurança e confidencialidade</h2>
          <p>
            As comunicações são cifradas (HTTPS), as palavras-passe nunca são guardadas em texto simples, e cada cliente
            só tem acesso aos seus próprios dados. Os registos técnicos (logs) não contêm dados pessoais desnecessários.
          </p>
        </section>
        <section>
          <h2>6. Conservação</h2>
          <p>
            Conservamos os dados enquanto a conta estiver activa e, depois disso, apenas pelo prazo exigido pela
            legislação comercial e fiscal. As cópias de segurança são eliminadas automaticamente ao fim de 30 dias.
          </p>
        </section>
        <section>
          <h2>7. Os seus direitos</h2>
          <p>
            Pode, a qualquer momento, pedir acesso, rectificação ou eliminação dos seus dados, opor-se ao tratamento ou
            retirar o consentimento, através de {contactos.email}. Pode também apresentar reclamação à APD.
          </p>
        </section>
        <section>
          <h2>8. Partilha com terceiros</h2>
          <p>
            Não vendemos dados pessoais. Recorremos apenas a prestadores técnicos necessários ao funcionamento do site
            (alojamento e base de dados), vinculados a deveres de confidencialidade.
          </p>
        </section>
      </article>
    </>
  );
}
