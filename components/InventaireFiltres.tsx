"use client";

import { useEffect, useMemo, useState } from "react";
import VehicleCard from "@/components/VehicleCard";
import { carrosserieLabel } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { VehiclePhoto } from "@/lib/photos";

/**
 * Barre de filtres de l'inventaire (côté client, instantané, sans rechargement).
 * Filtres : marque, carrosserie, année. Tri : prix croissant / décroissant.
 * Reçoit la liste complète depuis la page serveur et la filtre localement.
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

type Sort = "default" | "price_asc" | "price_desc";

export default function InventaireFiltres({
  vehicules,
  locale = "fr",
}: {
  vehicules: Vehicle[];
  locale?: Locale;
}) {
  const [make, setMake] = useState("");
  const [body, setBody] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState<Sort>("default");
  const [open, setOpen] = useState(false);
  // Pagination « Voir plus » : on n'affiche (et ne charge les images) que par
  // paquets de PAGE cartes. Les filtres/tri ci-dessous s'appliquent à TOUT
  // l'inventaire ; seule la portion rendue est limitée.
  const PAGE = 12;
  const [visible, setVisible] = useState(PAGE);

  const makes = useMemo(
    () => [...new Set(vehicules.map((v) => v.make).filter(Boolean))].sort(),
    [vehicules]
  );
  const bodies = useMemo(
    () =>
      [
        ...new Set(vehicules.map((v) => v.body_type).filter(Boolean)),
      ] as string[],
    [vehicules]
  );
  const years = useMemo(
    () =>
      [...new Set(vehicules.map((v) => v.year).filter(Boolean))].sort(
        (a, b) => b - a
      ),
    [vehicules]
  );

  const liste = useMemo(() => {
    let out = vehicules.filter(
      (v) =>
        (!make || v.make === make) &&
        (!body || v.body_type === body) &&
        (!year || String(v.year) === year)
    );
    if (sort === "price_asc" || sort === "price_desc") {
      out = [...out].sort((a, b) => {
        // Prix sur demande (null) toujours en dernier.
        const pa = a.price ?? Infinity;
        const pb = b.price ?? Infinity;
        return sort === "price_asc" ? pa - pb : pb - pa;
      });
    }
    return out;
  }, [vehicules, make, body, year, sort]);

  // Tout changement de filtre/tri réinitialise la pagination au 1er paquet.
  useEffect(() => {
    setVisible(PAGE);
  }, [make, body, year, sort]);

  const affichees = liste.slice(0, visible);
  const reste = liste.length - affichees.length;

  const actif = Boolean(make || body || year) || sort !== "default";
  const nbActifs =
    [make, body, year].filter(Boolean).length + (sort !== "default" ? 1 : 0);

  function reset() {
    setMake("");
    setBody("");
    setYear("");
    setSort("default");
  }

  return (
    <>
      <div className="inv-barre">
        <button
          type="button"
          className={`inv-filtres-btn ${open ? "est-ouvert" : ""}`}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true" fill="none">
            <path
              d="M3 5h14M6 10h8M9 15h2"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          {t(locale, "filter.button")}
          {nbActifs > 0 && <span className="inv-filtres-badge">{nbActifs}</span>}
        </button>

        <span className="inv-filtre-compte">
          {liste.length}{" "}
          {liste.length === 1
            ? t(locale, "filter.count_one")
            : t(locale, "filter.count_many")}
        </span>
      </div>

      {open && (
        <div className="inv-filtres-panneau">
          <select
            className="inv-filtre"
            value={make}
            onChange={(e) => setMake(e.target.value)}
            aria-label={t(locale, "filter.make")}
          >
            <option value="">{t(locale, "filter.all_makes")}</option>
            {makes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            className="inv-filtre"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-label={t(locale, "filter.body")}
          >
            <option value="">{t(locale, "filter.all_bodies")}</option>
            {bodies.map((b) => (
              <option key={b} value={b}>
                {carrosserieLabel(b, locale)}
              </option>
            ))}
          </select>

          <select
            className="inv-filtre"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label={t(locale, "filter.year")}
          >
            <option value="">{t(locale, "filter.all_years")}</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <select
            className="inv-filtre"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label={t(locale, "filter.sort")}
          >
            <option value="default">{t(locale, "sort.default")}</option>
            <option value="price_asc">{t(locale, "sort.price_asc")}</option>
            <option value="price_desc">{t(locale, "sort.price_desc")}</option>
          </select>

          {actif && (
            <button type="button" className="inv-filtre-reset" onClick={reset}>
              {t(locale, "filter.reset")}
            </button>
          )}
        </div>
      )}

      {liste.length > 0 ? (
        <>
          <div className="vehicules-grille">
            {affichees.map((v) => (
              <VehicleCard key={v.slug} v={v} locale={locale} />
            ))}
          </div>
          {reste > 0 && (
            <div className="inv-voirplus-zone">
              <button
                type="button"
                className="inv-voirplus"
                onClick={() => setVisible((n) => n + PAGE)}
              >
                {locale === "en"
                  ? `Load more (${reste})`
                  : `Voir plus (${reste})`}
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="vehicules-vide">{t(locale, "filter.none")}</p>
      )}
    </>
  );
}
