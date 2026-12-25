"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const CIBLES = ".vcard, [data-ghost], .fiche-specs > *, .fiche-desc > *, .etape, .option-card";

/**
 * Apparition en fondu au défilement. Utilise l'API Web Animations (aucune
 * classe modifiée) : sans JavaScript, tout reste simplement visible.
 */
export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const anims = new Map<Element, Animation>();
    const io = new IntersectionObserver((entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e, i) => {
          const a = anims.get(e.target);
          if (a) {
            a.effect?.updateTiming({ delay: i * 110 });
            a.play();
          }
          io.unobserve(e.target);
        });
    });

    const preparer = () => {
      document.querySelectorAll(CIBLES).forEach((el) => {
        if (anims.has(el) || el.getBoundingClientRect().top < window.innerHeight) return;
        const a = el.animate(
          [{ opacity: 0, translate: "0 28px" }, { opacity: 1, translate: "0 0" }],
          { duration: 1200, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }
        );
        a.pause();
        anims.set(el, a);
        io.observe(el);
      });
    };
    preparer();
    // Cartes ajoutées ensuite (« Voir plus », filtres).
    let image = 0;
    const mo = new MutationObserver(() => {
      if (!image) image = requestAnimationFrame(() => { image = 0; preparer(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(image);
      io.disconnect();
      mo.disconnect();
      anims.forEach((a) => a.cancel());
    };
  }, [pathname]);

  return null;
}
