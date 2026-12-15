import Link from "next/link";
import { formatPrix, formatKm } from "@/lib/format";
import { primaryPhotoUrl, sizedPhotoUrl, type VehiclePhoto } from "@/lib/photos";
import { t, type Locale } from "@/lib/i18n";

/**
 * Carte véhicule (aperçu), cliquable vers la fiche /vehicule/[slug].
 * Affiche la photo si elle existe (/public/cars/<slug>.jpg), sinon un repli SVG.
 * Les vraies photos remplaceront les placeholders à la Phase 6.
 */
type Vehicle = {
  slug: string;
  make: string;
  model: string;
  year: number;
  price: number | null;
  mileage_km: number | null;
  body_type: string | null;
  status: string;
  vehicle_photos?: VehiclePhoto[] | null;
};

export default function VehicleCard({
  v,
  featured = false,
  locale = "fr",
}: {
  v: Vehicle;
  featured?: boolean;
  locale?: Locale;
}) {
  const statut = t(locale, `status.${v.status}`);
  const primary = primaryPhotoUrl(v.vehicle_photos);
  // Carte d'inventaire : image redimensionnée (petite) → chargement rapide.
  // Sans photo, on affiche la silhouette SVG (voir plus bas).
  const img = primary ? sizedPhotoUrl(primary, featured ? 1100 : 700) : null;

  return (
    <Link
      href={`/vehicule/${v.slug}`}
      className={`vcard panneau ${featured ? "vcard--featured" : ""}`}
    >
      <div className="vcard-media">
        <span className={`badge badge-${v.status}`}>{statut}</span>
        {(v.status === "reserved" || v.status === "sold") && (
          <div className={`media-overlay media-overlay--${v.status}`}>
            <span>{t(locale, `status.${v.status}`)}</span>
          </div>
        )}
        {img ? (
          <>
            {/* Fond flou (même photo, recadrée) : remplit le rectangle pour qu'il
                n'y ait aucun vide autour de la photo entière affichée au centre. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img}
              alt=""
              aria-hidden="true"
              className="vcard-photo-fond"
              loading="lazy"
              decoding="async"
            />
            {/* Photo ENTIÈRE, nette, centrée (jamais recadrée). */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img}
              alt={`${v.make} ${v.model}`}
              className="vcard-photo"
              loading="lazy"
              decoding="async"
            />
          </>
        ) : (
          <svg
            className="vcard-silhouette"
            viewBox="0 0 200 90"
            aria-hidden="true"
            fill="none"
          >
            <path
              d="M14 62c8 2 164 2 172 0M22 62c-4 0-8-3-8-8 0-6 10-10 22-14 10-10 22-18 40-20 22-2 40 6 54 18 10 2 42 4 48 10 3 3 2 14-4 14"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="58" cy="64" r="12" stroke="currentColor" strokeWidth="2.2" />
            <circle cx="146" cy="64" r="12" stroke="currentColor" strokeWidth="2.2" />
          </svg>
        )}
      </div>

      <div className="vcard-body">
        <h3 className="vcard-titre">
          {v.make} {v.model}
        </h3>
        <p className="vcard-meta mono">
          {v.year} · {formatKm(v.mileage_km, locale)}
        </p>
        <p className="vcard-prix mono">{formatPrix(v.price, locale)}</p>
      </div>
    </Link>
  );
}
