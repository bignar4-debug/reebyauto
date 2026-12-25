import React from "react";
import { BULLET_RE, isHeading, extrairePrincipales } from "@/lib/description";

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

// Détails sans intérêt pour l'acheteur, écartés de la liste principale.
const BANAL_RE = /(sorties? d.échappement|embouts?|exhaust (tips|outlets)|quad exhaust|emblèmes?|écussons?|emblems?|badg|logos?|lettrage|injection|soupapes|valves?\b|arbres? à cames|camshaft|cylindrée|displacement|pommeau|shift knob|instrumentation|disques|brake (discs|rotors)|pneu(s|matiques)? .*dimension|\d{3}\/\d{2}\s*z?r\s*\d{2}|tapis|floor mats|porte-gobelets?|cup ?holders?)/i;
const MAX_PRINCIPALES = 10;
const MOTEUR_RE = /\b([VW](6|8|10|12)|flat.?6|boxer|[46] cylindres|[46].cylinder)\b|moteur .*(litres?|\d[.,]\d ?L)|\d[.,]\d[- ]?(litre|liter)/i;
const PUISSANCE_RE = /\d{3}\s*(chevaux|hp\b|ch\b|horsepower)/i;
const BOITE_RE = /(boîte|transmission|gearbox).*(rapports|vitesses|manuelle|automatique|speed|manual|automatic|PDK|tronic)/i;
const INTERIEUR_RE = /(cuir|sellerie|intérieur|habitacle|alcantara|leather|interior|upholstery)/i;
const SUIVI_RE = /(\bneu(fs?|ves?)\b|remplac|entretien|vidange|garantie|carfax|\bPPF\b|pellicule de protection|céramique|akrapovi|échappement .*(sport|performance|F1)|stage ?\d|reprogramm|modifi|installé|accident|warranty|replaced|\bnew\b|serviced|maintenance|ceramic|upgrade)/i;
// Grade d'essence : sans intérêt ici.
const CARBURANT_RE = /(octane|essence (9\d|super)|premium fuel|carburant)/i;

// Lignes promotionnelles redondantes sur le site lui-même.
const PROMO_RE = /^(reeby radar\b|reeby auto\s*[—–-]|découvrez (ce|d.autres)|discover (this|more|other))/i;
// Avis légal de Reeby : toujours conservé, en petit, à la fin.
const AVIS_RE = /(n.est ni propriétaire|neither (owns|the owner)|is not the owner|does not own|visuels générés|ai[- ]generated)/i;
// Déjà affichés dans le prix ou les spécifications.
const REDITE_RE = /^(prix demandé|asking price|kilométrage|mileage)\s*[:—–]\s*(environ\s*|approximately\s*)?[\d\s.,]+\s*(\$|km)?\s*(cad)?\s*$/i;
const FAIT_RE = /^([^:—–.]{3,30}?)\s*[:—–]\s+(.{1,90})$/;

type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] };

function rendreBlocs(blocks: Block[], cle: string) {
  return blocks.map((b, i) => {
    const k = `${cle}-${i}`;
    if (b.type === "ul") {
      return (
        <ul key={k} className="desc-ul">
          {b.items.map((it, j) => (
            <li key={j}>{renderInline(it, `${k}-${j}`)}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={k} className="desc-p">
        {renderInline(b.text, k)}
      </p>
    );
  });
}

export default function VehicleDescription({
  text,
  locale = "fr",
  interieur,
}: {
  text: string;
  locale?: string;
  interieur?: string | null;
}) {
  const intro: Block[] = [];
  const sections: string[] = [];
  // Secours : certaines fiches placent leur présentation sous un sous-titre.
  const secours: Block[] = [];
  const avis: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      if (!sections.length) intro.push({ type: "ul", items: list });
      list = [];
    }
  };

  const { reste, items } = extrairePrincipales(text);
  // Toutes les puces et lignes « Étiquette : valeur » de la fiche.
  const candidats = text
    .split("\n")
    .map((l) => l.trim().replace(/\*\*/g, ""))
    .map((l) => (BULLET_RE.test(l) ? l.replace(BULLET_RE, "") : FAIT_RE.exec(l)?.[2] ?? ""))
    .filter((l) => l && l.length <= 110 && !BANAL_RE.test(l) && !CARBURANT_RE.test(l));
  const pris = new Set<string>();
  const prendre = (motif: RegExp, max = 1) => {
    const r = candidats.filter((l) => motif.test(l) && !pris.has(l)).slice(0, max);
    r.forEach((l) => pris.add(l));
    return r;
  };
  const essentiel = [
    ...prendre(MOTEUR_RE),
    ...prendre(PUISSANCE_RE),
    ...prendre(BOITE_RE),
  ];
  const dedans = prendre(INTERIEUR_RE);
  if (!dedans.length && interieur) {
    dedans.push(`${locale === "en" ? "Interior" : "Intérieur"} : ${interieur}`);
  }
  const suivi = prendre(SUIVI_RE, 6);
  const principales = [...essentiel, ...dedans];
  for (const it of items) {
    if (principales.length >= MAX_PRINCIPALES) break;
    // Pas de doublon moteur / boîte, ni de kilométrage (déjà dans les spécifications).
    if (MOTEUR_RE.test(it) || PUISSANCE_RE.test(it) || BOITE_RE.test(it) || /\d\s*km\b/i.test(it)) continue;
    if (!pris.has(it) && !BANAL_RE.test(it) && !CARBURANT_RE.test(it)) principales.push(it);
  }

  for (const brute of reste.split("\n")) {
    const line = brute.trim();
    if (line === "") continue;
    const nu = line.replace(/\*\*/g, "");
    if (BULLET_RE.test(line)) {
      list.push(line.replace(BULLET_RE, ""));
      continue;
    }
    flush();
    if (AVIS_RE.test(nu)) avis.push(nu);
    else if (PROMO_RE.test(nu) || REDITE_RE.test(nu)) continue;
    else if (isHeading(line)) sections.push(nu);
    else {
      // Les lignes « Étiquette : valeur » répètent les spécifications.
      if (!sections.length) {
        if (!FAIT_RE.test(nu)) intro.push({ type: "p", text: line });
      } else if (nu.length > 120 && secours.length < 2) secours.push({ type: "p", text: line });
    }
  }
  flush();

  const longueur = intro.reduce((n, b) => n + (b.type === "p" ? b.text.length : 0), 0);
  if (longueur < 150) intro.push(...secours);

  return (
    <div className="desc-riche">
      <div className="desc-intro">{rendreBlocs(intro, "i")}</div>
      {principales.length > 0 && (
        <div className="desc-principales">
          <h3 className="desc-h">
            {locale === "en" ? "Key features" : "Caractéristiques principales"}
          </h3>
          <ul>
            {principales.map((it, i) => (
              <li key={i}>{renderInline(it, `c${i}`)}</li>
            ))}
          </ul>
        </div>
      )}
      {suivi.length > 0 && (
        <div className="desc-principales">
          <h3 className="desc-h">
            {locale === "en" ? "Service and upgrades" : "Entretien et modifications"}
          </h3>
          <ul>
            {suivi.map((it, i) => (
              <li key={i}>{renderInline(it, `e${i}`)}</li>
            ))}
          </ul>
        </div>
      )}
      {avis.length > 0 && (
        <div className="desc-note">
          {avis.map((a, i) => (
            <p key={i}>{a}</p>
          ))}
        </div>
      )}
    </div>
  );
}
