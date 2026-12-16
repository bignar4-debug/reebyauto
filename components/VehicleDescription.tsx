import React from "react";

/**
 * Rend la description d'un véhicule, écrite en « Markdown léger » par l'admin :
 *   - **texte en gras**            → <strong> (et une ligne entièrement en gras
 *                                    devient un sous-titre)
 *   - lignes « - … » / « • … »     → liste à puces
 *   - TITRES EN MAJUSCULES / « … :» → sous-titres de section
 *   - lignes vides                 → séparation de paragraphes
 *   - reste                        → paragraphe
 *
 * Avant, tout était jeté dans une seule liste à puces (les « ** » et « - »
 * s'affichaient littéralement, les phrases devenaient des puces).
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  // Découpe sur les paires `**` → alterne texte / gras.
  return text.split("**").map((part, i) =>
    i % 2 === 1 ? (
      <strong key={`${keyPrefix}-b${i}`}>{part}</strong>
    ) : (
      <React.Fragment key={`${keyPrefix}-t${i}`}>{part}</React.Fragment>
    )
  );
}

const BULLET_RE = /^\s*[-–—•]\s+/;

function isHeading(line: string): boolean {
  if (/^\*\*.+\*\*$/.test(line)) return true; // ligne entièrement en gras
  const plain = line.replace(/\*\*/g, "");
  if (plain.length <= 48 && /:\s*$/.test(plain)) return true; // « Titre : »
  if (
    plain.length >= 6 &&
    plain.length <= 48 &&
    !/\d/.test(plain) && // exclut les specs type « V8 4.3L », « BMW M6 »
    /[A-ZÀ-ÖØ-Þ]/.test(plain) &&
    plain === plain.toUpperCase() &&
    !/[.!?]$/.test(plain)
  )
    return true; // TITRE EN MAJUSCULES (ex. CARACTÉRISTIQUES)
  return false;
}

type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] };

export default function VehicleDescription({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim());
  const blocks: Block[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push({ type: "ul", items: list });
      list = [];
    }
  };

  for (const line of lines) {
    // Une ligne vide ne coupe PAS une liste : des puces séparées par des lignes
    // vides restent regroupées (chaque paragraphe est déjà un bloc par ligne).
    if (line === "") continue;
    if (BULLET_RE.test(line)) {
      list.push(line.replace(BULLET_RE, ""));
      continue;
    }
    flush();
    if (isHeading(line)) {
      blocks.push({ type: "h", text: line.replace(/^\*\*|\*\*$/g, "") });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  flush();

  return (
    <div className="desc-riche">
      {blocks.map((b, i) => {
        if (b.type === "h") {
          return (
            <h3 key={i} className="desc-h">
              {renderInline(b.text, `h${i}`)}
            </h3>
          );
        }
        if (b.type === "ul") {
          return (
            <ul key={i} className="desc-ul">
              {b.items.map((it, j) => (
                <li key={j}>{renderInline(it, `u${i}-${j}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="desc-p">
            {renderInline(b.text, `p${i}`)}
          </p>
        );
      })}
    </div>
  );
}
