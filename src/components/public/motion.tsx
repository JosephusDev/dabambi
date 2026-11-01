"use client";

/**
 * Movimento do site público, com o mínimo de JavaScript:
 * - <Surgir />: um único IntersectionObserver para todos os elementos com `data-surgir`.
 *   Só esconde o que está ABAIXO do ecrã no momento em que a página abre — o que já está
 *   visível nunca pisca, e sem JavaScript tudo aparece normalmente (bom para SEO e redes lentas).
 * - <CabecalhoRolagem />: marca <html data-rolado> para o cabeçalho ganhar sombra ao rolar.
 * Com "reduzir movimento" activo no sistema, nada é escondido nem animado.
 */
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function Surgir() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          e.target.removeAttribute("data-oculto");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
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
