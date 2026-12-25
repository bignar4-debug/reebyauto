import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVehicleBySlug } from "@/lib/data";
import { allPhotoUrls } from "@/lib/photos";
import { formatPrix, formatKm, carrosserieLabel, specValue } from "@/lib/format";
import VehicleGallery from "@/components/VehicleGallery";
import OffreButton from "@/components/OffreButton";
import PlusPhotosButton from "@/components/PlusPhotosButton";
import VehicleDescription from "@/components/VehicleDescription";
import ServiceButtons from "@/components/ServiceButtons";
import { getLocale } from "@/lib/getLocale";
import { t } from "@/lib/i18n";
import { pageMeta, jsonLd, localePath, estAnnonceTiers, SITE_URL } from "@/lib/seo";

const getVehicule = getVehicleBySlug;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const v = await getVehicule(slug);
  if (!v) return { title: "Véhicule introuvable · Reeby Auto", robots: { index: false } };
  const locale = await getLocale();
  const nom = `${v.year} ${v.make} ${v.model}`;
  const details = [formatKm(v.mileage_km, locale), formatPrix(v.price, locale)].join(" · ");
  const photo = allPhotoUrls(v.vehicle_photos)[0];
  return pageMeta(
    `/vehicule/${slug}`,
    locale,
    locale === "en" ? `${nom} for sale, Montreal | Reeby Auto` : `${nom} à vendre, Montréal | Reeby Auto`,
    locale === "en"
      ? `${nom} for sale: ${details}. See photos and details at Reeby Auto, Greater Montreal.`
      : `${nom} à vendre : ${details}. Photos et détails chez Reeby Auto, grande région de Montréal.`,
    photo
  );
}

export default async function FicheVehicule({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getLocale();
  const v = await getVehicule(slug);
  if (!v) notFound();

  const photos = allPhotoUrls(v.vehicle_photos);

  const specs = [
    [t(locale, "fiche.mileage"), formatKm(v.mileage_km, locale)],
    [t(locale, "fiche.body"), carrosserieLabel(v.body_type, locale)],
    [t(locale, "fiche.transmission"), specValue(v.transmission, locale)],
    [t(locale, "fiche.drivetrain"), specValue(v.drivetrain, locale)],
    [t(locale, "fiche.fuel"), specValue(v.fuel, locale)],
    [t(locale, "fiche.ext_color"), specValue(v.exterior_color, locale)],
    [t(locale, "fiche.int_color"), specValue(v.interior_color, locale)],
  ];

  // Description : anglais si dispo en mode EN, sinon la version française.
  // Le rendu (titres, paragraphes, puces) est géré par <VehicleDescription>.
  const descEn =
    typeof v.description_en === "string" && v.description_en.trim()
      ? v.description_en
      : null;
  const descSource = locale === "en" ? descEn ?? v.description : v.description;
  const descText: string =
    typeof descSource === "string" ? descSource : "";

  // Données structurées. Pas d'« offre » pour une annonce que Reeby ne possède pas.
  const donnees = {
    "@context": "https://schema.org",
    "@type": "Car",
    name: `${v.year} ${v.make} ${v.model}`,
    brand: { "@type": "Brand", name: v.make },
    model: v.model,
    vehicleModelDate: String(v.year),
    url: `${SITE_URL}${localePath(`/vehicule/${slug}`, locale)}`,
    image: photos.slice(0, 5),
    ...(v.mileage_km != null && {
      mileageFromOdometer: { "@type": "QuantitativeValue", value: v.mileage_km, unitCode: "KMT" },
    }),
    ...(v.price != null && !estAnnonceTiers(v.description) && {
      offers: {
        "@type": "Offer",
        price: v.price,
        priceCurrency: "CAD",
        availability: v.status === "sold" ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      },
    }),
  };

  return (
    <div className="contenu page fiche">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(donnees) }} />
      <Link href="/#vehicules" className="fiche-retour">
        {t(locale, "fiche.back")}
      </Link>

      <div className="fiche-grille">
        {/* Galerie */}
        <VehicleGallery
          photos={photos}
          alt={`${v.make} ${v.model} ${v.year}`}
          status={v.status}
          locale={locale}
        />

        {/* Infos */}
        <div className="fiche-infos">
          <p className="surtitre">{carrosserieLabel(v.body_type, locale)}</p>
          <h1 className="fiche-titre">
            {v.make} {v.model} {v.year}
          </h1>
          <p className="fiche-prix mono">{formatPrix(v.price, locale)}</p>

          <div className="fiche-actions">
            <OffreButton
              vehicleId={v.id}
              vehicleLabel={`${v.make} ${v.model} ${v.year}`}
              locale={locale}
            />
            <PlusPhotosButton
              vehicleId={v.id}
              vehicleLabel={`${v.make} ${v.model} ${v.year}`}
              locale={locale}
            />
            <Link href="/contact" className="fiche-questions">
              {t(locale, "offer.questions")}
            </Link>
          </div>
        </div>
      </div>

      {/* Spécifications */}
      <section className="fiche-specs" aria-label={t(locale, "fiche.specs_title")}>
        <h2 className="fiche-section-titre">{t(locale, "fiche.specs_title")}</h2>
        <dl className="specs-grille">
          {specs.map(([label, val]) => (
            <div key={label} className="spec">
              <dt className="spec-label">{label}</dt>
              <dd className="spec-val mono">{val}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Services pour ce véhicule */}
      <section
        className="fiche-services-section"
        aria-label={t(locale, "service.section_title")}
      >
        <h2 className="fiche-section-titre">
          {t(locale, "service.section_title")}
        </h2>
        <ServiceButtons
          vehicleId={v.id}
          vehicleLabel={`${v.make} ${v.model} ${v.year}`}
          locale={locale}
        />
      </section>

      {/* Description complète (titres, paragraphes et puces) */}
      {descText.trim().length > 0 && (
        <section
          className="fiche-desc"
          aria-label={t(locale, "fiche.description_title")}
        >
          <h2 className="fiche-section-titre">
            {t(locale, "fiche.description_title")}
          </h2>
          <VehicleDescription
            text={descText}
            locale={locale}
            interieur={v.interior_color ? specValue(v.interior_color, locale) : null}
          />
        </section>
      )}
    </div>
  );
}
