import Image from "next/image";
import SocialLinks from "@/components/SocialLinks";
import { CONTACT } from "@/lib/social";
import { t, type Locale } from "@/lib/i18n";

/**
 * Pied de page (présent sur toutes les pages).
 */
export default function Footer({ locale }: { locale: Locale }) {
  return (
    <footer className="pied">
      <div className="pied-grille">
        {/* Colonne marque */}
        <div className="pied-marque">
          <Image
            src="/logo.png"
            alt="Reeby Auto"
            width={1080}
            height={608}
            className="pied-logo"
          />
          <p className="pied-region">{t(locale, "footer.region")}</p>
          <SocialLinks className="pied-social" />
        </div>

        {/* Colonne contact */}
        <div className="pied-contact">
          <h2 className="pied-titre">{t(locale, "footer.contact")}</h2>
          <ul className="pied-liste">
            <li>
              <a href={CONTACT.telHref} className="mono">
                {CONTACT.telAffiche}
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT.courriel}`}>{CONTACT.courriel}</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="pied-bas">
        <p className="pied-credit">
          {t(locale, "footer.designed_by")}{" "}
          <a
            href="https://vivia-ai.ca"
            target="_blank"
            rel="noopener noreferrer"
            className="pied-credit-lien"
          >
            Vivia AI
          </a>
        </p>
      </div>
    </footer>
  );
}
