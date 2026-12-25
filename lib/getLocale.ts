import { cookies, headers } from "next/headers";
import type { Locale } from "./i18n";

/**
 * Langue de la page : les adresses « /en/… » sont toujours en anglais (utile
 * pour Google) ; sinon le cookie `locale` du visiteur, français par défaut.
 */
export async function getLocale(): Promise<Locale> {
  if ((await headers()).get("x-locale") === "en") return "en";
  const store = await cookies();
  return store.get("locale")?.value === "en" ? "en" : "fr";
}
