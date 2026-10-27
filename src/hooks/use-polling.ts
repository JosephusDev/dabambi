"use client";

/**
 * Executa `fn` de `intervaloMs` em `intervaloMs`, mas SÓ com o separador visível
 * (com `imediato`, corre também logo ao montar).
 * Porquê: sem WebSockets (serverless), o polling leve é a forma mais simples de ter dados
 * actualizados; pausá-lo em segundo plano poupa dados móveis e pedidos à base de dados.
 */
import { useEffect, useRef } from "react";

export function usePolling(
  fn: () => void | Promise<void>,
  intervaloMs: number,
  { activo = true, imediato = false }: { activo?: boolean; imediato?: boolean } = {},
) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });

  useEffect(() => {
    if (!activo) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const tick = () => void ref.current();
    const iniciar = () => {
      if (timer === null) timer = setInterval(tick, intervaloMs);
    };
    const parar = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        tick(); // ao voltar ao separador, actualiza logo
        iniciar();
      } else parar();
    };
    if (imediato) tick();
    if (document.visibilityState === "visible") iniciar();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      parar();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [intervaloMs, activo, imediato]);
}
