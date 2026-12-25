"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GA_ID, CLE_CONSENTEMENT, suivre } from "@/lib/analytics";
import type { Locale } from "@/lib/i18n";

/**
 * Mesure d'audience désactivée par défaut (Loi 25) : rien n'est chargé tant
 * que le visiteur n'a pas cliqué « Accepter ». Absent si aucun identifiant.
 */
export default function Consentement({ locale }: { locale: Locale }) {
  const [choix, setChoix] = useState<string | null>("inconnu");

  useEffect(() => {
    let lu: string | null = null;
    try {
      lu = localStorage.getItem(CLE_CONSENTEMENT);
    } catch {}
    setChoix(lu);
  }, []);

  useEffect(() => {
    if (!GA_ID || choix !== "oui" || document.getElementById("ga")) return;
    const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () {
      // gtag attend l'objet `arguments`, pas un tableau.
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer.push(arguments);
    };
    w.gtag("js", new Date());
    w.gtag("config", GA_ID);
    const s = document.createElement("script");
    s.id = "ga";
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
    const clic = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="tel:"]');
      if (a) suivre("clic_telephone");
    };
    document.addEventListener("click", clic);
    return () => document.removeEventListener("click", clic);
  }, [choix]);

  if (!GA_ID || choix === "oui" || choix === "non" || choix === "inconnu") return null;

  const choisir = (v: "oui" | "non") => {
    try {
      localStorage.setItem(CLE_CONSENTEMENT, v);
    } catch {}
    setChoix(v);
  };
  const en = locale === "en";

  return (
    <div className="consentement" role="dialog" aria-label={en ? "Cookies" : "Témoins"}>
      <p>
        {en
          ? "May we measure site traffic with Google Analytics? Nothing is measured unless you accept. "
          : "Pouvons-nous mesurer la fréquentation avec Google Analytics ? Rien n'est mesuré sans votre accord. "}
        <Link href="/confidentialite">{en ? "Privacy" : "Confidentialité"}</Link>
      </p>
      <div>
        <button type="button" onClick={() => choisir("non")}>{en ? "Decline" : "Refuser"}</button>
        <button type="button" onClick={() => choisir("oui")}>{en ? "Accept" : "Accepter"}</button>
      </div>
    </div>
  );
}
