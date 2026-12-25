"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import VehicleCard from "@/components/VehicleCard";
import { carrosserieLabel, specValue } from "@/lib/format";
import { t, type Locale } from "@/lib/i18n";
import type { VehiclePhoto } from "@/lib/photos";

/**
 * Barre de filtres de l'inventaire (côté client, instantané, sans rechargement).
 * Filtres : marque, année, km, carrosserie, transmission, rouage, carburant,
 * couleur. Tri : prix croissant / décroissant.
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
  transmission?: string | null;
  drivetrain?: string | null;
  fuel?: string | null;
  exterior_color?: string | null;
  status: string;
  vehicle_photos?: VehiclePhoto[] | null;
};

type Sort = "default" | "price_asc" | "price_desc";

const CRITERES = ["make", "body", "trans", "drive", "fuel", "color"] as const;
type Critere = (typeof CRITERES)[number];

const VIDE = {
  q: "", make: "", body: "", trans: "", drive: "", fuel: "", color: "",
  anMin: "", anMax: "", kmMin: "", kmMax: "",
};

// Pastilles de couleur (noms FR et EN).
const PASTILLES: Record<string, string> = {
  blanc: "#f4f4f4", white: "#f4f4f4", noir: "#111", black: "#111",
  gris: "#8b8d90", grey: "#8b8d90", bleu: "#2458b8", blue: "#2458b8",
  rouge: "#b3202a", red: "#b3202a", jaune: "#e8c31d", yellow: "#e8c31d",
  vert: "#3f6b45", green: "#3f6b45", orange: "#e06a1b", bronze: "#8c6a43",
  argent: "#c8cacd", silver: "#c8cacd",
};

export default function InventaireFiltres({
  vehicules,
  locale = "fr",
}: {
  vehicules: Vehicle[];
  locale?: Locale;
}) {
  const en = locale === "en";
  const [f, setF] = useState(VIDE);
  const [sort, setSort] = useState<Sort>("default");
  const [open, setOpen] = useState(false);
  // Pagination « Voir plus » : les filtres s'appliquent à TOUT l'inventaire,
  // seule la portion affichée est limitée.
  const PAGE = 12;
  const [visible, setVisible] = useState(PAGE);
  const set = (cle: keyof typeof VIDE, valeur: string) =>
    setF((x) => ({ ...x, [cle]: valeur }));

  // Valeur affichée de chaque critère : unifie la casse et la langue de saisie
  // (« Awd » = « AWD », « Noire » = « Noir », « Vert mat » = « Vert »).
  const lire = useMemo(() => {
    const spec = (x?: string | null) => (x ? specValue(x, locale) : "");
    const marques = new Map<string, string>();
    for (const m of vehicules.map((v) => v.make).filter(Boolean).sort()) {
      if (!marques.has(m.toLowerCase())) marques.set(m.toLowerCase(), m);
    }
    return {
      make: (v: Vehicle) => marques.get(v.make?.toLowerCase()) ?? "",
      body: (v: Vehicle) =>
        v.body_type ? carrosserieLabel(v.body_type, locale) : "",
      trans: (v: Vehicle) => spec(v.transmission),
      drive: (v: Vehicle) => spec(v.drivetrain),
      fuel: (v: Vehicle) => spec(v.fuel),
      color: (v: Vehicle) => spec(v.exterior_color).split(" ")[0],
    };
  }, [vehicules, locale]);

  // Choix proposés, avec le nombre de véhicules pour chacun.
  const choix = useMemo(() => {
    const compter = (cle: Critere, toujours: string[] = []) => {
      const n = new Map<string, number>(toujours.map((t) => [t, 0]));
      for (const v of vehicules) {
        const x = lire[cle](v);
        if (x) n.set(x, (n.get(x) ?? 0) + 1);
      }
      return [...n].sort(([a], [b]) => a.localeCompare(b));
    };
    return {
      make: compter("make"),
      body: compter("body"),
      trans: compter("trans"),
      drive: compter("drive"),
      // Carburants toujours visibles, même à zéro.
      fuel: compter(
        "fuel",
        ["Essence", "Diesel", "Électrique", "Hybride"].map((x) =>
          specValue(x, locale)
        )
      ),
      color: compter("color"),
    };
  }, [vehicules, lire, locale]);

  const years = useMemo(
    () =>
      [...new Set(vehicules.map((v) => v.year).filter(Boolean))].sort(
        (a, b) => b - a
      ),
    [vehicules]
  );

  const liste = useMemo(() => {
    const mots = f.q.toLowerCase().split(/\s+/).filter(Boolean);
    const km = (v: Vehicle) => v.mileage_km;
    let out = vehicules.filter(
      (v) =>
        mots.every((m) =>
          `${v.year} ${v.make} ${v.model}`.toLowerCase().includes(m)
        ) &&
        CRITERES.every((c) => !f[c] || lire[c](v) === f[c]) &&
        (!f.anMin || v.year >= Number(f.anMin)) &&
        (!f.anMax || v.year <= Number(f.anMax)) &&
        (!f.kmMin || (km(v) !== null && km(v)! >= Number(f.kmMin))) &&
        (!f.kmMax || (km(v) !== null && km(v)! <= Number(f.kmMax)))
    );
    if (sort !== "default") {
      out = [...out].sort((a, b) => {
        // Prix sur demande (null) toujours en dernier.
        if (a.price === null) return 1;
        if (b.price === null) return -1;
        return sort === "price_asc" ? a.price - b.price : b.price - a.price;
      });
    }
    return out;
  }, [vehicules, f, sort, lire]);

  // Tout changement de filtre/tri réinitialise la pagination au 1er paquet.
  useEffect(() => {
    setVisible(PAGE);
  }, [f, sort]);

  const affichees = liste.slice(0, visible);
  const reste = liste.length - affichees.length;

  const nbActifs =
    Object.values(f).filter(Boolean).length + (sort !== "default" ? 1 : 0);
  const actif = nbActifs > 0;

  function reset() {
    setF(VIDE);
    setSort("default");
  }

  // Liste à cocher (marque) ou puces (autres critères) : un clic active,
  // un second clic retire.
  const options = (cle: Critere) =>
    choix[cle].map(([nom, n]) => (
      <button
        key={nom}
        type="button"
        aria-pressed={f[cle] === nom}
        disabled={n === 0}
        onClick={() => set(cle, f[cle] === nom ? "" : nom)}
      >
        {cle === "color" && (
          <i style={{ background: PASTILLES[nom.toLowerCase()] ?? "#777" }} />
        )}
        <span>{nom}</span>
        <small>{n}</small>
      </button>
    ));

  const section = (titre: string, contenu: ReactNode) => (
    <details className="inv-section" >
      <summary>{titre}</summary>
      {contenu}
    </details>
  );

  const annee = (cle: "anMin" | "anMax", vide: string) => (
    <select
      className="inv-filtre"
      value={f[cle]}
      onChange={(e) => set(cle, e.target.value)}
      aria-label={`${en ? "Year" : "Année"} ${vide}`}
    >
      <option value="">{vide}</option>
      {years.map((y) => (
        <option key={y} value={String(y)}>
          {y}
        </option>
      ))}
    </select>
  );

  const kilometres = (cle: "kmMin" | "kmMax", vide: string) => (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      step={5000}
      className="inv-recherche"
      value={f[cle]}
      onChange={(e) => set(cle, e.target.value)}
      placeholder={vide}
      aria-label={`km ${vide}`}
    />
  );

  return (
    <div className="inv-disposition">
      <button
        type="button"
        className={`inv-filtres-btn inv-mobile ${open ? "est-ouvert" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        {t(locale, "filter.button")}
        {nbActifs > 0 && <span className="inv-filtres-badge">{nbActifs}</span>}
      </button>

      <aside className={`inv-cote ${open ? "est-ouvert" : ""}`}>
        <div className="inv-cote-tete">
          <h2>{t(locale, "filter.button")}</h2>
          {actif && (
            <button type="button" className="inv-filtre-reset" onClick={reset}>
              {t(locale, "filter.reset")}
            </button>
          )}
        </div>

        <input
          type="search"
          className="inv-recherche"
          value={f.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder={en ? "Search…" : "Rechercher…"}
          aria-label={en ? "Search" : "Rechercher"}
        />

        {section(
          en ? "Sort by price" : "Trier par prix",
          <div className="inv-duo">
            {(
              [
                ["price_asc", en ? "Low to high ↑" : "Croissant ↑"],
                ["price_desc", en ? "High to low ↓" : "Décroissant ↓"],
              ] as const
            ).map(([valeur, nom]) => (
              <button
                key={valeur}
                type="button"
                aria-pressed={sort === valeur}
                onClick={() => setSort(sort === valeur ? "default" : valeur)}
              >
                {nom}
              </button>
            ))}
          </div>,
        )}
        {section(
          en ? "Make" : "Marque",
          <div className="inv-liste">{options("make")}</div>,
        )}
        {section(
          en ? "Year" : "Année",
          <div className="inv-duo">
            {annee("anMin", en ? "From" : "De")}
            {annee("anMax", en ? "To" : "À")}
          </div>
        )}
        {section(
          en ? "Mileage (km)" : "Kilométrage",
          <div className="inv-duo">
            {kilometres("kmMin", "Min")}
            {kilometres("kmMax", "Max")}
          </div>
        )}
        {section(
          en ? "Body" : "Carrosserie",
          <div className="inv-puces">{options("body")}</div>
        )}
        {section(
          "Transmission",
          <div className="inv-puces">{options("trans")}</div>
        )}
        {section(
          en ? "Drive type" : "Rouage",
          <div className="inv-puces">{options("drive")}</div>
        )}
        {section(
          en ? "Fuel" : "Carburant",
          <div className="inv-puces">{options("fuel")}</div>
        )}
        {section(
          en ? "Colour" : "Couleur",
          <div className="inv-puces">{options("color")}</div>
        )}
      </aside>

      <div className="inv-contenu">
        <p className="inv-filtre-compte">
          {liste.length}{" "}
          {liste.length === 1
            ? t(locale, "filter.count_one")
            : t(locale, "filter.count_many")}
        </p>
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
      </div>
    </div>
  );
}
