import type { MetadataRoute } from "next";
import { getPublishedVehicles } from "@/lib/data";
import { SITE_URL, localePath } from "@/lib/seo";

export const revalidate = 3600;

/** Toutes les pages publiques et chaque véhicule publié, en français et en anglais. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const vehicules = await getPublishedVehicles();
  const chemins = [
    "/",
    "/inventaire",
    "/vendre",
    "/a-propos",
    "/contact",
    "/confidentialite",
    ...vehicules.map((v) => `/vehicule/${v.slug}`),
  ];
  return chemins.map((c) => {
    const fr = `${SITE_URL}${c === "/" ? "" : c}`;
    const en = `${SITE_URL}${localePath(c, "en")}`;
    return { url: fr, alternates: { languages: { "fr-CA": fr, "en-CA": en } } };
  });
}
