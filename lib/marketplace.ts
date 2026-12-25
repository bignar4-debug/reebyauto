/**
 * Lecture d'une annonce Marketplace publique, sans connexion à Facebook.
 * La mention « Sold / Vendu » n'apparaît qu'après le rendu JavaScript,
 * d'où le navigateur sans interface.
 */
import puppeteer, { type Browser } from "puppeteer-core";

export type EtatAnnonce = "vendu" | "en_vente" | "illisible";

/** N'accepte que des liens https vers Facebook. */
export function lienFacebook(valeur: string): string | null {
  try {
    const u = new URL(valeur.trim());
    const ok = u.protocol === "https:" && /^(www\.|m\.|web\.)?facebook\.com$/.test(u.hostname);
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Interprète le texte affiché d'une page d'annonce. */
export function interpreter(texte: string): EtatAnnonce {
  // Sans la fiche du véhicule, on ne conclut rien (mur de connexion, retrait…).
  const fin = texte.search(/About this vehicle|À propos de ce véhicule/i);
  if (fin < 0) return "illisible";
  // La mention précède le titre : « Sold · 2020 Mercedes… ». On ne regarde
  // que l'en-tête, jamais la description ni les suggestions.
  return /(^|\n)\s*(sold|vendu)\s*·/i.test(texte.slice(0, fin)) ? "vendu" : "en_vente";
}

export async function ouvrirNavigateur(): Promise<Browser> {
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }
  return puppeteer.launch({ channel: "chrome", headless: true });
}

export async function lireAnnonce(nav: Browser, url: string): Promise<EtatAnnonce> {
  const page = await nav.newPage();
  try {
    await page.setExtraHTTPHeaders({ "Accept-Language": "en-US,en" });
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
    await page.waitForFunction(
      "/About this vehicle|À propos de ce véhicule/i.test(document.body.innerText)",
      { timeout: 10_000 }
    );
    return interpreter(String(await page.evaluate("document.body.innerText")));
  } catch {
    return "illisible";
  } finally {
    await page.close().catch(() => {});
  }
}
