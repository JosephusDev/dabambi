"use client";

/**
 * Movimento do site público, com o mínimo de JavaScript:
 * - <Surgir />: um único IntersectionObserver para todos os elementos com `data-surgir`.
 *   Só esconde o que está ABAIXO do ecrã no momento em que a página abre — o que já está
 *   visível nunca pisca, e sem JavaScript tudo aparece normalmente (bom para SEO e redes lentas).
 * - <CabecalhoRolagem />: marca <html data-rolado> para o cabeçalho ganhar sombra ao rolar.
 * Com "reduzir movimento" activo no sistema, os elementos só desvanecem (sem deslocações) —
 * regra em globals.css.
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function Surgir() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          e.target.removeAttribute("data-oculto");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );

    const preparar = (el: Element) => {
      if (el.hasAttribute("data-preparado")) return;
      el.setAttribute("data-preparado", "");
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        el.setAttribute("data-oculto", "");
        io.observe(el);
      }
    };
    const varrer = (raiz: ParentNode) => raiz.querySelectorAll("[data-surgir]").forEach(preparar);
    varrer(document);

    // Conteúdo que chega depois (streaming, navegação no cliente).
    const mo = new MutationObserver((mutacoes) => {
      for (const m of mutacoes)
        m.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.matches("[data-surgir]")) preparar(n);
          varrer(n);
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      // Ao mudar de página, nada pode ficar escondido.
      document.querySelectorAll("[data-oculto]").forEach((el) => el.removeAttribute("data-oculto"));
    };
  }, [pathname]);

  return null;
}

export function CabecalhoRolagem() {
  useEffect(() => {
    const html = document.documentElement;
    const atualizar = () => html.toggleAttribute("data-rolado", window.scrollY > 8);
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
    return () => {
      window.removeEventListener("scroll", atualizar);
      html.removeAttribute("data-rolado");
    };
  }, []);
  return null;
}

/**
 * Número que conta de 0 até ao valor quando entra no ecrã. No HTML vai já o valor final
 * (sem JavaScript, ou com "reduzir movimento", mostra-se logo o número certo).
 */
export function Contador({ valor, duracao = 1600 }: { valor: number; duracao?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || valor <= 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    el.textContent = "0";
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        const inicio = performance.now();
        const passo = (agora: number) => {
          const t = Math.min(1, (agora - inicio) / duracao);
          const suave = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(valor * suave));
          if (t < 1) raf = requestAnimationFrame(passo);
        };
        raf = requestAnimationFrame(passo);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = String(valor);
    };
  }, [valor, duracao]);

  return (
    <span ref={ref} className="tabular-nums">
      {valor}
    </span>
  );
}
