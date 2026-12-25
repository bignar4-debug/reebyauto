import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n";

export const SITE_URL = "https://reebyauto.com";

/** Adresse publique d'une page dans la langue voulue (« /en/… » pour l'anglais). */
export function localePath(path: string, locale: Locale) {
  return locale === "en" ? `/en${path === "/" ? "" : path}` : path;
}

/** Titre, description, adresse canonique, versions FR/EN et aperçu de partage. */
export function pageMeta(
  path: string,
  locale: Locale,
  title: string,
  description: string,
  image = "/logo.png"
): Metadata {
  const url = localePath(path, locale);
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        "fr-CA": path,
        "en-CA": localePath(path, "en"),
        "x-default": path,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Reeby Auto",
      locale: locale === "en" ? "en_CA" : "fr_CA",
      type: "website",
      images: [image],
    },
  };
}

/** JSON-LD sûr à insérer dans une balise <script>. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

/** Annonce d'un véhicule que Reeby ne possède pas (avis légal présent). */
export const estAnnonceTiers = (description: string | null | undefined) =>
  /(n.est ni propriétaire|neither owns|is not the owner)/i.test(description ?? "");
