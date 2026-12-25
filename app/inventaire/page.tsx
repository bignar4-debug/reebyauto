import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import InventaireFiltres from "@/components/InventaireFiltres";
import { getPublishedVehicles } from "@/lib/data";
import { getLocale } from "@/lib/getLocale";
import { t } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return locale === "en"
    ? pageMeta("/inventaire", locale, "Exceptional cars for sale in Montreal · Reeby Auto", "Sports, luxury and collector cars for sale in Greater Montreal. Photos, price and mileage.")
    : pageMeta("/inventaire", locale, "Autos d'exception à vendre à Montréal · Reeby Auto", "Voitures sport, de luxe et de collection à vendre dans la grande région de Montréal. Photos, prix et kilométrage.");
}

export default async function Inventaire() {
  const locale = await getLocale();
  const vehicules = await getPublishedVehicles();

  return (
    <div className="contenu page">
      <header className="page-tete" data-ghost={t(locale, "nav.inventory")}>
        <p className="surtitre">{t(locale, "inv.eyebrow")}</p>
        <h1 className="page-titre display">{t(locale, "inv.title")}</h1>
        <p className="page-sous">{t(locale, "inv.sub")}</p>
      </header>

      {vehicules && vehicules.length > 0 ? (
        <InventaireFiltres vehicules={vehicules} locale={locale} />
      ) : (
        <p className="vehicules-vide">{t(locale, "inv.empty")}</p>
      )}
    </div>
  );
}
