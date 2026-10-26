"use client";

/**
 * Formulário de contacto (RF01). Valida no browser com o mesmo schema Zod que a Server Action usa.
 */
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormCheckbox, FormInput, FormTextarea } from "@/components/forms/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { contactoSchema } from "@/lib/validations/contact";
import { submitContactAction } from "@/server/actions/contact";

export function ContactForm() {
  const [pending, startTransition] = useTransition();
  const form = useForm({
    resolver: zodResolver(contactoSchema),
    defaultValues: { nome: "", email: "", telefone: "", mensagem: "", consentimento: false, website: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    startTransition(async () => {
      const result = await submitContactAction(values);
      if (result.ok) {
        toast.success(result.message ?? "Mensagem enviada.");
        form.reset();
        return;
      }
      for (const [campo, mensagens] of Object.entries(result.fieldErrors ?? {})) {
        form.setError(campo as keyof typeof values, { message: mensagens[0] });
      }
      toast.error(result.error);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Formulário de contacto">
      <FieldGroup>
        <FormInput control={form.control} name="nome" label="Nome" autoComplete="name" />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormInput control={form.control} name="email" label="E-mail" type="email" autoComplete="email" />
          <FormInput
            control={form.control}
            name="telefone"
            label="Telefone (opcional)"
            type="tel"
            autoComplete="tel"
            placeholder="923 456 789"
          />
        </div>
        <FormTextarea control={form.control} name="mensagem" label="Mensagem" rows={5} />
        {/* Campo-armadilha anti-spam: escondido de pessoas e de leitores de ecrã. */}
        <div aria-hidden className="absolute -left-[9999px]">
          <label htmlFor="website">Website</label>
          <input id="website" tabIndex={-1} autoComplete="off" {...form.register("website")} />
        </div>
        <FormCheckbox
          control={form.control}
          name="consentimento"
          label={
            <span>
              Autorizo o tratamento dos meus dados para responder a este pedido, nos termos da{" "}
              <Link href="/privacidade" className="text-brand-blue underline underline-offset-4">
                Política de Privacidade
              </Link>
              .
            </span>
          }
        />
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending ? <Spinner aria-hidden /> : null}
          {pending ? "A enviar…" : "Enviar mensagem"}
        </Button>
      </FieldGroup>
    </form>
  );
}
