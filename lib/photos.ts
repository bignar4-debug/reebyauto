/**
 * Photos de véhicules stockées dans Supabase Storage (bucket public
 * "vehicle-photos"). On construit l'URL publique et on choisit la photo
 * principale (is_primary, sinon la plus petite position).
 */
export type VehiclePhoto = {
  storage_path: string;
  // Optionnels : les cartes ne chargent que la couverture (is_primary filtré
  // côté requête), donc seules les fiches détaillées fournissent ces champs.
  is_primary?: boolean | null;
  position?: number | null;
};

/**
 * Convertit une URL publique Supabase en version redimensionnée via le
 * redimensionnement intégré de Supabase (endpoint render/image, servi par le
 * même CDN). On demande seulement la largeur affichée → fichier beaucoup plus
 * léger, sans perte visible. Les URLs non-Supabase (repli) sont inchangées.
 */
export function sizedPhotoUrl(
  url: string | null | undefined,
  width: number,
  quality = 82
): string | null {
  if (!url) return url ?? null;
  const marker = "/storage/v1/object/public/";
  if (!url.includes(marker)) return url; // repli (SVG, etc.) : on ne touche pas
  const rendered = url.replace(marker, "/storage/v1/render/image/public/");
  return `${rendered}?width=${width}&quality=${quality}`;
}

/**
 * Génère un `srcSet` Supabase (plusieurs largeurs) pour le même visuel.
 * Le navigateur choisit la variante selon la taille d'affichage ET la densité
 * d'écran (DPR) → un écran 1× télécharge une image plus légère qu'un écran 2×.
 * Retourne null pour les URLs non-Supabase (repli).
 */
export function photoSrcSet(
  url: string | null | undefined,
  widths: number[],
  quality = 70
): string | null {
  if (!url || !url.includes("/storage/v1/object/public/")) return null;
  return widths
    .map((w) => `${sizedPhotoUrl(url, w, quality)} ${w}w`)
    .join(", ");
}

export function primaryPhotoUrl(
  photos: VehiclePhoto[] | null | undefined
): string | null {
  if (!photos || photos.length === 0) return null;
  const sorted = [...photos].sort((a, b) => {
    const pa = a.is_primary ? 1 : 0;
    const pb = b.is_primary ? 1 : 0;
    if (pb !== pa) return pb - pa;
    return (a.position ?? 0) - (b.position ?? 0);
  });
  const base =
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    "https://qhgpcrrnglgzonarnkwb.supabase.co";
  return `${base}/storage/v1/object/public/vehicle-photos/${sorted[0].storage_path}`;
}

/** Toutes les photos, principale d'abord puis par position, en URLs publiques. */
export function allPhotoUrls(
  photos: VehiclePhoto[] | null | undefined
): string[] {
  if (!photos || photos.length === 0) return [];
  const base =
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    "https://qhgpcrrnglgzonarnkwb.supabase.co";
  return [...photos]
    .sort((a, b) => {
      const pa = a.is_primary ? 1 : 0;
      const pb = b.is_primary ? 1 : 0;
      if (pb !== pa) return pb - pa;
      return (a.position ?? 0) - (b.position ?? 0);
    })
    .map(
      (p) =>
        `${base}/storage/v1/object/public/vehicle-photos/${p.storage_path}`
    );
}
