"use client";

/**
 * Modo claro/escuro com next-themes (classe `.dark` no <html>, preferência guardada no browser).
 */
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props} />;
}
