"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { t, type Locale } from "@/lib/i18n";

/**
 * Hero : vidéo de fond + logo Reeby centré par-dessus.
 * Séquence d'intro : au chargement, une lumière dorée fait le tour du logo
 * (~1 s), puis la vidéo démarre derrière, le logo restant à la même place.
 */
export default function Hero({ locale }: { locale: Locale }) {
  const [lance, setLance] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const reduit = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const demarrer = () => {
      setLance(true);
      videoRef.current?.play().catch(() => {});
    };

    if (reduit) {
      demarrer();
      return;
    }
    const t = setTimeout(demarrer, 1100);
    return () => clearTimeout(t);
  }, []);

  return (
    <section className={`hero-v ${lance ? "est-lance" : ""}`}>
      <video
        ref={videoRef}
        className="hero-v-video"
        muted
        loop
        playsInline
        // preload="none" : la vidéo ne se télécharge pas à l'ouverture de la
        // page (elle pesait 6,1 Mo chargés d'emblée). Elle est récupérée au
        // moment où l'intro la lance (play() après ~1,1 s), derrière le fond
        // sombre + logo déjà affichés — aucun changement visuel.
        preload="none"
      >
        {/* WebM (VP9) d'abord : ~25 % plus léger à qualité identique, pour les
            navigateurs récents. MP4 en secours pour les anciens (vieux Safari/iOS).
            Chaque navigateur ne télécharge qu'une seule des deux sources. */}
        {/* Téléphone en mode portrait : seule la partie centrale est visible,
            on ne télécharge donc qu'elle. */}
        <source media="(max-width: 760px) and (orientation: portrait)" src="/hero-mobile.webm" type="video/webm" />
        <source media="(max-width: 760px) and (orientation: portrait)" src="/hero-mobile.mp4" type="video/mp4" />
        <source src="/hero.webm" type="video/webm" />
        <source src="/hero.mp4" type="video/mp4" />
      </video>
      <div className="hero-v-voile" aria-hidden="true" />

      <div className="hero-v-centre">
        <div className="hero-v-logo">
          <span className="hero-v-ring" aria-hidden="true" />
          <Image
            src="/logo.png"
            alt="Reeby Auto"
            width={1080}
            height={608}
            className="hero-v-logo-img"
            priority
          />
        </div>

        <h1 className="hero-v-titre display">
          {locale === "en" ? "Exceptional, without compromise." : "L'exception, sans compromis."}
        </h1>

        <div className="hero-v-actions">
          <Link href="/inventaire" className="btn btn-primaire">
            {t(locale, "hero.cta_inventory")}
          </Link>
          <Link href="/vendre" className="btn btn-secondaire">
            {t(locale, "hero.cta_sell")}
          </Link>
        </div>
      </div>
    </section>
  );
}
