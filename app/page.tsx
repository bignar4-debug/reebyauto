import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import Hero from "@/components/Hero";
import Defile from "@/components/Defile";
import VehicleCard from "@/components/VehicleCard";
import { getPublishedVehicles } from "@/lib/data";
import { getLocale } from "@/lib/getLocale";
import { t } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return locale === "en"
    ? pageMeta("/", locale, "Reeby Auto · Exceptional vehicles in Montreal", "Sports, luxury and collector cars in Greater Montreal. Buy or sell your vehicle with Reeby Auto.")
    : pageMeta("/", locale, "Reeby Auto · Véhicules d'exception à Montréal", "Voitures sport, de luxe et de collection dans la grande région de Montréal. Achetez ou vendez avec Reeby Auto.");
}

export default async function Accueil() {
  const locale = await getLocale();
  const all = await getPublishedVehicles();
  // Tri par statut (disponible, réservé, vendu) puis display_order, côté JS
  // pour partager le même cache que l'inventaire.
  const ordre: Record<string, number> = { available: 0, reserved: 1, sold: 2 };
  const vehicules = [...all].sort(
    (a, b) => (ordre[a.status] ?? 1) - (ordre[b.status] ?? 1)
  );

  return (
    <>
      <Hero locale={locale} />
      <Defile locale={locale} />

      <section id="vehicules" className="contenu vehicules">
        <header className="vehicules-tete" data-ghost={t(locale, "nav.inventory")}>
          <div>
            <p className="surtitre">{t(locale, "home.eyebrow")}</p>
            <h2 className="vehicules-titre display">{t(locale, "home.title")}</h2>
          </div>
          <Link href="/inventaire" className="vehicules-lien">
            {t(locale, "home.all")}
          </Link>
        </header>

        {vehicules && vehicules.length > 0 ? (
          <>
            <div className="vehicules-grille">
              {vehicules.map((v, i) => (
                <VehicleCard key={v.slug} v={v} priority={i < 2} locale={locale} />
              ))}
            </div>
          </>
        ) : (
          <p className="vehicules-vide">{t(locale, "home.empty")}</p>
        )}
      </section>
    </>
  );
}
