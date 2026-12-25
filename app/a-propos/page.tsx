import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";
import { getLocale } from "@/lib/getLocale";
import { t } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return locale === "en"
    ? pageMeta("/a-propos", locale, "About Jonni Langlois · Reeby Auto", "Jonni Langlois, founder of Reeby Auto in Montreal: a passion for cars and knowledge of the market.")
    : pageMeta("/a-propos", locale, "À propos de Jonni Langlois · Reeby Auto", "Jonni Langlois, fondateur de Reeby Auto à Montréal : passion de l'automobile et connaissance du marché.");
}

export default async function APropos() {
  const locale = await getLocale();
  return (
    <div className="contenu page">
      <header className="page-tete" data-ghost={t(locale, "nav.about")}>
        <p className="surtitre">{t(locale, "about.eyebrow")}</p>
        <h1 className="page-titre display">{t(locale, "about.title")}</h1>
      </header>

      <div className="apropos-corps">
        <div className="prose">
          <p>
            {t(locale, "about.p1_a")}
            <strong>{t(locale, "about.p1_strong")}</strong>
            {t(locale, "about.p1_b")}
          </p>
          <p>
            {t(locale, "about.p2_a")}
            <strong>{t(locale, "about.p2_strong")}</strong>
            {t(locale, "about.p2_b")}
          </p>
        </div>
      </div>

      <section className="cta-bande">
        <Link href="/inventaire" className="btn btn-primaire">
          {t(locale, "hero.cta_inventory")}
        </Link>
        <Link href="/vendre" className="btn btn-secondaire">
          {t(locale, "hero.cta_sell")}
        </Link>
      </section>
    </div>
  );
}
