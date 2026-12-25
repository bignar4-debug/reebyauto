import Link from "next/link";
import { formatPrix, formatKm } from "@/lib/format";
import {
  primaryPhotoUrl,
  sizedPhotoUrl,
  photoSrcSet,
  type VehiclePhoto,
} from "@/lib/photos";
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
  priority = false,
  locale = "fr",
}: {
  v: Vehicle;
  priority?: boolean;
  locale?: Locale;
}) {
  const primary = primaryPhotoUrl(v.vehicle_photos);
  // La photo entière reste visible (contain). Le navigateur choisit la largeur
  // selon la taille affichée et la densité d'écran.
  const img = primary ? sizedPhotoUrl(primary, 900, 72) : null;
  const srcSet = primary
    ? photoSrcSet(primary, [480, 640, 900, 1200], 72)
    : null;
  const sizes = "(max-width: 640px) 100vw, (max-width: 860px) 50vw, 400px";

  return (
    <Link href={`/vehicule/${v.slug}`} className="vcard">
      <div className="vcard-media">
        {(v.status === "reserved" || v.status === "sold") && (
          <div className={`media-overlay media-overlay--${v.status}`}>
            <span>{t(locale, `status.${v.status}`)}</span>
          </div>
        )}
        {img ? (
          // Photo principale : remplit la carte (format paysage des photos).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={img}
            {...(srcSet ? { srcSet, sizes } : {})}
            alt={`${v.make} ${v.model}`}
            className="vcard-photo"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
          />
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
          {v.year} {v.make} {v.model}
        </h3>
        <span className="vcard-prix">{formatPrix(v.price, locale)}</span>
        <p className="vcard-meta">
          {formatKm(v.mileage_km, locale)}
        </p>
      </div>
    </Link>
  );
}
