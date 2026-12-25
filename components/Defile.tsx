"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "@/lib/i18n";

const ITEMS: Record<Locale, string[]> = {
  fr: ["Véhicules inspectés", "Une seule taxe", "Rapport CARFAX",
    "Financement", "Transport", "Grande région de Montréal"],
  en: ["Inspected vehicles", "Single tax", "CARFAX report",
    "Financing", "Transport", "Greater Montreal area"],
};

/** Points forts ; la ligne avance seulement quand on fait défiler la page. */
export default function Defile({ locale }: { locale: Locale }) {
  const piste = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Suit le doigt de l'utilisateur : pas d'animation autonome.
    let image = 0;
    let boucle = 0;
    const mesurer = () => {
      boucle = (piste.current?.scrollWidth ?? 0) / 2;
    };
    const placer = () => {
      image = 0;
      const el = piste.current;
      if (!el || !boucle) return;
      el.style.transform = `translate3d(${-((window.scrollY * 0.6) % boucle)}px,0,0)`;
    };
    const auDefilement = () => {
      if (!image) image = requestAnimationFrame(placer);
    };
    mesurer();
    placer();
    document.fonts?.ready.then(mesurer);
    window.addEventListener("resize", mesurer, { passive: true });
    window.addEventListener("scroll", auDefilement, { passive: true });
    return () => {
      window.removeEventListener("scroll", auDefilement);
      window.removeEventListener("resize", mesurer);
      cancelAnimationFrame(image);
    };
  }, []);

  return (
    <div className="defile">
      <div className="defile-piste" ref={piste}>
        {[0, 1].map((n) => (
          <ul key={n} aria-hidden={n === 1}>
            {ITEMS[locale].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
