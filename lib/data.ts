import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

/**
 * Couche de données MISE EN CACHE.
 *
 * Les pages lisent le cookie `locale` (getLocale), ce qui les rend « dynamiques »
 * : sans cache, Supabase était interrogé à CHAQUE visite → TTFB lent. Ici on
 * enveloppe les requêtes dans unstable_cache : le résultat de la requête est
 * partagé entre toutes les visites et rafraîchi périodiquement (revalidate).
 * La page reste dynamique (langue) mais n'attend plus la base à chaque requête.
 */

// Champs STRICTEMENT nécessaires à une carte + UNIQUEMENT sa photo de couverture.
// On ne charge PAS les ~7 à 10 photos de chaque véhicule ici : seule la photo
// principale (is_primary) sert à la carte. Cela divise par ~7 à 10 le poids de
// la requête ET de la charge sérialisée envoyée au navigateur (liste complète).
const CARD_FIELDS =
  "slug, make, model, year, price, mileage_km, body_type, transmission, drivetrain, fuel, exterior_color, status, display_order, vehicle_photos(storage_path)";

const REVALIDATE = 120; // secondes : un nouveau véhicule apparaît en ≤ 2 min

/**
 * Tous les véhicules publiés (champs des cartes), triés par display_order.
 * Le filtre `vehicle_photos.is_primary = true` ne remonte QUE la couverture
 * (embed non-inner → les véhicules sans photo restent listés, silhouette).
 */
export const getPublishedVehicles = unstable_cache(
  async () => {
    const { data } = await supabase
      .from("vehicles")
      .select(CARD_FIELDS)
      .eq("published", true)
      .eq("vehicle_photos.is_primary", true)
      .order("display_order", { ascending: true });
    return data ?? [];
  },
  ["published-vehicles-v2"],
  { revalidate: REVALIDATE, tags: ["vehicles"] }
);

/** Un véhicule publié par slug (fiche détaillée), avec toutes ses photos. */
export const getVehicleBySlug = unstable_cache(
  async (slug: string) => {
    const { data } = await supabase
      .from("vehicles")
      .select("*, vehicle_photos(storage_path, is_primary, position)")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    return data;
  },
  ["vehicle-by-slug"],
  { revalidate: REVALIDATE, tags: ["vehicles"] }
);
