"use client";

/**
 * Campos de formulário reutilizáveis: react-hook-form (Controller) + componentes Field do shadcn.
 * Cada campo liga o <label> ao input (htmlFor/id) e anuncia o erro aos leitores de ecrã
 * (aria-invalid + aria-describedby), cumprindo a WCAG 2.1 AA.
 */
import type { ComponentProps, ReactNode } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type BaseProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
};

export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  description,
  ...inputProps
}: BaseProps<T> & Omit<ComponentProps<typeof Input>, "name" | "value" | "onChange" | "onBlur">) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `campo-${name}`;
        const descId = description ? `${id}-desc` : undefined;
        const errId = fieldState.error ? `${id}-erro` : undefined;
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
              {...inputProps}
              {...field}
              value={(field.value as string | undefined) ?? ""}
              id={id}
              aria-invalid={fieldState.invalid}
              aria-describedby={[descId, errId].filter(Boolean).join(" ") || undefined}
            />
            {description ? <FieldDescription id={descId}>{description}</FieldDescription> : null}
            {fieldState.error ? <FieldError id={errId} errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}

export function FormTextarea<T extends FieldValues>({
  control,
  name,
  label,
  description,
  ...textareaProps
}: BaseProps<T> & Omit<ComponentProps<typeof Textarea>, "name" | "value" | "onChange" | "onBlur">) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `campo-${name}`;
        const errId = fieldState.error ? `${id}-erro` : undefined;
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Textarea
              {...textareaProps}
              {...field}
              value={(field.value as string | undefined) ?? ""}
              id={id}
              aria-invalid={fieldState.invalid}
              aria-describedby={errId}
            />
            {description ? <FieldDescription>{description}</FieldDescription> : null}
            {fieldState.error ? <FieldError id={errId} errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}

export function FormCheckbox<T extends FieldValues>({ control, name, label, description }: BaseProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `campo-${name}`;
        const errId = fieldState.error ? `${id}-erro` : undefined;
        return (
          <Field orientation="horizontal" data-invalid={fieldState.invalid}>
            <Checkbox
              id={id}
              name={field.name}
              checked={field.value === true}
              onCheckedChange={(v) => field.onChange(v === true)}
              onBlur={field.onBlur}
              ref={field.ref}
              aria-invalid={fieldState.invalid}
              aria-describedby={errId}
            />
            <FieldContent>
              <FieldLabel htmlFor={id} className="font-normal">
                {label}
              </FieldLabel>
              {description ? <FieldDescription>{description}</FieldDescription> : null}
              {fieldState.error ? <FieldError id={errId} errors={[fieldState.error]} /> : null}
            </FieldContent>
          </Field>
        );
      }}
    />
  );
}

export function FormSelect<T extends FieldValues>({
  control,
  name,
  label,
  description,
  opcoes,
  placeholder,
}: BaseProps<T> & { opcoes: readonly { value: string; label: string }[]; placeholder?: string }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `campo-${name}`;
        const errId = fieldState.error ? `${id}-erro` : undefined;
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Select name={field.name} value={(field.value as string | undefined) ?? ""} onValueChange={field.onChange}>
              <SelectTrigger id={id} aria-invalid={fieldState.invalid} aria-describedby={errId} onBlur={field.onBlur}>
                <SelectValue placeholder={placeholder ?? "Escolha uma opção"} />
              </SelectTrigger>
              <SelectContent>
                {opcoes.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {description ? <FieldDescription>{description}</FieldDescription> : null}
            {fieldState.error ? <FieldError id={errId} errors={[fieldState.error]} /> : null}
          </Field>
        );
      }}
    />
  );
}
