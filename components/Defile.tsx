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
    // Navigateurs récents : le CSS suit le défilement lui-même, hors du fil
    // principal (fluide sur téléphone). Le code ci-dessous sert aux autres.
    if (CSS.supports("animation-timeline: scroll()")) return;
    let image = 0;
    let boucle = 0;
    let actuel = window.scrollY * 0.5;
    // On rejoint la position visée en douceur : pas d'à-coups entre deux
    // événements de défilement.
    const animer = () => {
      image = 0;
      const el = piste.current;
      if (!el || !boucle) return;
      const vise = window.scrollY * 0.5;
      actuel += (vise - actuel) * 0.18;
      if (Math.abs(vise - actuel) < 0.3) actuel = vise;
      else image = requestAnimationFrame(animer);
      el.style.transform = `translate3d(${-(actuel % boucle)}px,0,0)`;
    };
    const relancer = () => {
      if (!image) image = requestAnimationFrame(animer);
    };
    const mesurer = () => {
      boucle = (piste.current?.scrollWidth ?? 0) / 2;
      relancer();
    };
    mesurer();
    document.fonts?.ready.then(mesurer);
    window.addEventListener("scroll", relancer, { passive: true });
    window.addEventListener("resize", mesurer, { passive: true });
    return () => {
      window.removeEventListener("scroll", relancer);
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
