/** Événements de mesure : sans effet tant que le visiteur n'a pas accepté. */
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const CLE_CONSENTEMENT = "consentement-mesure";

export function suivre(evenement: string, details: Record<string, string> = {}) {
  if (typeof window === "undefined") return;
  (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", evenement, details);
}
