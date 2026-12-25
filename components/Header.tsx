"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { t, type Locale } from "@/lib/i18n";

/**
 * Barre de navigation.
 * Sur l'accueil : transparente sur le héro, noire dès qu'on défile.
 * Sur les autres pages : toujours visible.
 */

const LIENS = [
  { href: "/", key: "nav.home" },
  { href: "/inventaire", key: "nav.inventory" },
  { href: "/vendre", key: "nav.sell" },
  { href: "/a-propos", key: "nav.about" },
  { href: "/contact", key: "nav.contact" },
];

export default function Header({ locale }: { locale: Locale }) {
  const pathname = (usePathname() || "/").replace(/^\/en(?=\/|$)/, "") || "/";
  const [ouvert, setOuvert] = useState(false);
  const estAccueil = pathname === "/";
  const [solide, setSolide] = useState(!estAccueil);

  useEffect(() => {
    setOuvert(false);
    if (!estAccueil) {
      setSolide(true);
      return;
    }
    const onScroll = () => {
      // La barre n'arrive qu'une fois la vidéo entièrement dépassée.
      const hero = document.querySelector(".hero-v");
      setSolide(!!hero && hero.getBoundingClientRect().bottom <= 60);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [estAccueil]);

  const estActif = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className={`entete est-visible ${solide || ouvert ? "" : "cachee"}`}>
      <nav className="nav-inner" aria-label="Navigation principale">
        <Link
          href="/"
          className="nav-logo"
          onClick={() => setOuvert(false)}
        >
          <Image
            src="/logo.png"
            alt="Reeby Auto"
            width={1080}
            height={608}
            className="nav-logo-img"
            priority
          />
        </Link>

        {/* Liens : rangée horizontale sur écran large, menu déroulant sur mobile */}
        <ul className={`nav-liens ${ouvert ? "est-ouvert" : ""}`}>
          {LIENS.map((lien) => (
            <li key={lien.href}>
              <Link
                href={lien.href}
                className={`nav-lien ${estActif(lien.href) ? "actif" : ""}`}
                aria-current={estActif(lien.href) ? "page" : undefined}
                onClick={() => setOuvert(false)}
              >
                {t(locale, lien.key)}
              </Link>
            </li>
          ))}
        </ul>

        <div className="nav-droite">
          {/* Bouton menu : visible seulement sur mobile (via CSS) */}
          <button
            type="button"
            className="nav-menu-btn"
            aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={ouvert}
            onClick={() => setOuvert((v) => !v)}
          >
            <span className="nav-menu-barre" />
            <span className="nav-menu-barre" />
            <span className="nav-menu-barre" />
          </button>
        </div>
      </nav>
    </header>
  );
}
