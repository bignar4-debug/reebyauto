/** Lecture de la description « Markdown léger », partagée par la fiche et l'admin. */

export const BULLET_RE = /^\s*[-–—•]\s+/;

export function isHeading(line: string): boolean {
  if (/^\*\*.+\*\*$/.test(line)) return true; // ligne entièrement en gras
  const plain = line.replace(/\*\*/g, "");
  if (plain.length <= 48 && /:\s*$/.test(plain)) return true; // « Titre : »
  if (
    plain.length >= 6 &&
    plain.length <= 48 &&
    !/\d/.test(plain) &&
    /[A-ZÀ-ÖØ-Þ]/.test(plain) &&
    plain === plain.toUpperCase() &&
    !/[.!?]$/.test(plain)
  )
    return true; // TITRE EN MAJUSCULES
  // Titre simple : « Motorisation et performance »
  return (
    plain.length <= 52 &&
    /^\p{Lu}/u.test(plain) &&
    /\s/.test(plain) &&
    !/[\d.!?;,:—–|]/.test(plain)
  );
}

// Du plus précis au plus général : le premier qui existe devient la liste principale.
const PRINCIPALES = [
  /caractéristiques principales|key features|main features/i,
  /points forts|highlights/i,
  /équipements?|equipment|features/i,
  /caractéristiques/i,
];

const nettoyer = (l: string) => l.replace(/\*\*/g, "").replace(/:\s*$/, "").trim();

/** Retire la liste principale du texte et la retourne à part. */
export function extrairePrincipales(texte: string): { reste: string; items: string[] } {
  const lignes = texte.split("\n");
  for (const motif of PRINCIPALES) {
    for (let i = 0; i < lignes.length; i++) {
      const titre = lignes[i].trim();
      if (BULLET_RE.test(titre) || !isHeading(titre) || !motif.test(nettoyer(titre))) continue;
      const items: string[] = [];
      let fin = i + 1;
      for (; fin < lignes.length; fin++) {
        const l = lignes[fin].trim();
        if (l === "") continue;
        if (!BULLET_RE.test(l)) break;
        items.push(l.replace(BULLET_RE, ""));
      }
      if (!items.length) continue;
      const reste = [...lignes.slice(0, i), ...lignes.slice(fin)].join("\n").trim();
      return { reste, items };
    }
  }
  return { reste: texte, items: [] };
}

/** Réunit la description et la liste (une caractéristique par ligne). */
export function composerDescription(texte: string, liste: string): string {
  const items = liste
    .split("\n")
    .map((l) => l.trim().replace(/^[-–—•✓✔]\s*/, ""))
    .filter(Boolean);
  if (!items.length) return texte.trim();
  return [texte.trim(), ["Caractéristiques principales", ...items.map((i) => `- ${i}`)].join("\n")]
    .filter(Boolean)
    .join("\n\n");
}
