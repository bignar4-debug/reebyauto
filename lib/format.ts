/**
 * Formats des données de véhicules, adaptés à la langue (fr-CA / en-CA).
 */
import { t, type Locale } from "./i18n";

/** 84500 -> "84 500 $" (fr) / "$84,500" (en). null -> "Prix sur demande". */
export function formatPrix(
  valeur: number | null | undefined,
  locale: Locale = "fr"
): string {
  if (valeur == null) return t(locale, "price.on_request");
  const nf = new Intl.NumberFormat(locale === "en" ? "en-CA" : "fr-CA");
  return locale === "en" ? `$${nf.format(valeur)}` : `${nf.format(valeur)} $`;
}

/** 83000 -> "83 000 km" (fr) / "83,000 km" (en). null -> n/d · n/a. */
export function formatKm(
  valeur: number | null | undefined,
  locale: Locale = "fr"
): string {
  if (valeur == null) return t(locale, "value.na");
  const nf = new Intl.NumberFormat(locale === "en" ? "en-CA" : "fr-CA");
  return `${nf.format(valeur)} km`;
}

const CARROSSERIE_SLUGS = [
  "coupe",
  "convertible",
  "sedan",
  "suv",
  "hatchback",
  "wagon",
  "truck",
];

/** Libellé traduit de la carrosserie (slug -> texte). */
export function carrosserieLabel(
  slug: string | null | undefined,
  locale: Locale = "fr"
): string {
  if (!slug) return t(locale, "value.na");
  return CARROSSERIE_SLUGS.includes(slug) ? t(locale, `body.${slug}`) : slug;
}

/** Options du menu carrosserie (admin, français uniquement). */
export const CARROSSERIE_OPTIONS = [
  { value: "coupe", label: "Coupé" },
  { value: "convertible", label: "Cabriolet" },
  { value: "sedan", label: "Berline" },
  { value: "suv", label: "VUS" },
  { value: "hatchback", label: "Sportback" },
  { value: "wagon", label: "Familiale" },
  { value: "truck", label: "Camion" },
];

// Traduction BIDIRECTIONNELLE des valeurs de fiche courantes (couleur,
// carburant, transmission, rouage). Les valeurs en base sont parfois saisies en
// français, parfois en anglais : on traduit vers la langue AFFICHÉE, quelle que
// soit la langue de saisie (ex. « White » → « Blanc » sur le site FR). Les noms
// propres (Connolly, Morning Frost…) sont laissés tels quels.
type SpecTerm = { fr: string; en: string };

// Chaque alias (en minuscules, FR ou EN) pointe vers le libellé localisé.
const SPEC_TERMS: Record<string, SpecTerm> = {
  // Couleurs
  jaune: { fr: "Jaune", en: "Yellow" }, yellow: { fr: "Jaune", en: "Yellow" },
  noir: { fr: "Noir", en: "Black" }, noire: { fr: "Noir", en: "Black" },
  black: { fr: "Noir", en: "Black" },
  blanc: { fr: "Blanc", en: "White" }, blanche: { fr: "Blanc", en: "White" },
  white: { fr: "Blanc", en: "White" },
  rouge: { fr: "Rouge", en: "Red" }, red: { fr: "Rouge", en: "Red" },
  bleu: { fr: "Bleu", en: "Blue" }, bleue: { fr: "Bleu", en: "Blue" },
  blue: { fr: "Bleu", en: "Blue" },
  gris: { fr: "Gris", en: "Grey" }, grise: { fr: "Gris", en: "Grey" },
  grey: { fr: "Gris", en: "Grey" }, gray: { fr: "Gris", en: "Grey" },
  vert: { fr: "Vert", en: "Green" }, verte: { fr: "Vert", en: "Green" },
  green: { fr: "Vert", en: "Green" },
  argent: { fr: "Argent", en: "Silver" }, silver: { fr: "Argent", en: "Silver" },
  orange: { fr: "Orange", en: "Orange" },
  brun: { fr: "Brun", en: "Brown" }, brune: { fr: "Brun", en: "Brown" },
  brown: { fr: "Brun", en: "Brown" },
  beige: { fr: "Beige", en: "Beige" },
  or: { fr: "Or", en: "Gold" }, gold: { fr: "Or", en: "Gold" },
  doré: { fr: "Or", en: "Gold" }, dore: { fr: "Or", en: "Gold" },
  charcoal: { fr: "Anthracite", en: "Charcoal" },
  anthracite: { fr: "Anthracite", en: "Charcoal" },
  tan: { fr: "Fauve", en: "Tan" },
  cream: { fr: "Crème", en: "Cream" }, crème: { fr: "Crème", en: "Cream" },
  creme: { fr: "Crème", en: "Cream" },
  // Carburant
  essence: { fr: "Essence", en: "Gasoline" },
  gasoline: { fr: "Essence", en: "Gasoline" }, gas: { fr: "Essence", en: "Gasoline" },
  diesel: { fr: "Diesel", en: "Diesel" },
  hybride: { fr: "Hybride", en: "Hybrid" }, hybrid: { fr: "Hybride", en: "Hybrid" },
  électrique: { fr: "Électrique", en: "Electric" },
  electrique: { fr: "Électrique", en: "Electric" },
  electric: { fr: "Électrique", en: "Electric" },
  // Transmission
  manuelle: { fr: "Manuelle", en: "Manual" }, manuel: { fr: "Manuelle", en: "Manual" },
  manual: { fr: "Manuelle", en: "Manual" },
  automatique: { fr: "Automatique", en: "Automatic" },
  automatic: { fr: "Automatique", en: "Automatic" },
  // Rouage
  rwd: { fr: "Propulsion", en: "RWD" }, awd: { fr: "Intégrale", en: "AWD" },
  fwd: { fr: "Traction", en: "FWD" },
};

// Expressions de plusieurs mots (traitées avant le mot à mot).
const SPEC_PHRASES: { re: RegExp; term: SpecTerm }[] = [
  { re: /two[-\s]?tone/gi, term: { fr: "deux tons", en: "two-tone" } },
];

/**
 * Localise une valeur de spécification vers la langue affichée (FR ou EN),
 * quelle que soit la langue de saisie. Les mots inconnus (noms propres) sont
 * conservés tels quels.
 */
export function specValue(
  value: string | null | undefined,
  locale: Locale
): string {
  if (!value) return t(locale, "value.na");
  let out = value.trim();
  for (const { re, term } of SPEC_PHRASES) {
    out = out.replace(re, locale === "en" ? term.en : term.fr);
  }
  out = out.replace(/[A-Za-zÀ-ÿ]+/g, (w) => {
    const term = SPEC_TERMS[w.toLowerCase()];
    return term ? (locale === "en" ? term.en : term.fr) : w;
  });
  return out;
}

/** "Porsche 911 Carrera S 2021" -> "porsche-911-carrera-s-2021" */
export function slugify(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
