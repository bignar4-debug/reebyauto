import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { lienFacebook, lireAnnonce, ouvrirNavigateur } from "@/lib/marketplace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string
  );

type Ligne = {
  vehicle_id: string;
  url: string;
  sold_at: string | null;
  notified_at: string | null;
  fail_count: number;
  vehicles: { make: string; model: string; year: number; status: string } | null;
};

/**
 * Vérification quotidienne (tâche planifiée Vercel, 9 h à Montréal).
 * Envoie un courriel seulement si une annonce vient d'être marquée vendue,
 * ou si une annonce est illisible depuis 2 jours. Ne modifie aucun véhicule.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  // Deux déclenchements (13 h et 14 h UTC) ; un seul tombe à 9 h à Montréal,
  // été comme hiver.
  const heure = Number(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Toronto",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );
  const maintenant = new URL(req.url).searchParams.has("maintenant"); // essai manuel
  if (heure !== 9 && !maintenant) return NextResponse.json({ ok: true, ignore: true });

  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!cle) return NextResponse.json({ ok: false, error: "config" }, { status: 500 });
  const db = createClient(SUPABASE_URL, cle, { auth: { persistSession: false } });

  const { data, error } = await db
    .from("marketplace_links")
    .select("vehicle_id, url, sold_at, notified_at, fail_count, vehicles(make, model, year, status)")
    .is("notified_at", null)
    .order("checked_at", { ascending: true, nullsFirst: true });
  if (error) return NextResponse.json({ ok: false, error: "db" }, { status: 500 });

  // Les véhicules déjà marqués vendus sur le site n'ont plus à être surveillés.
  const lignes = (data as unknown as Ligne[]).filter((l) => l.vehicles?.status !== "sold");
  const vendus: Ligne[] = [];
  const illisibles: Ligne[] = [];

  if (lignes.length) {
    const nav = await ouvrirNavigateur();
    const debut = Date.now();
    try {
      for (const l of lignes) {
        if (Date.now() - debut > 250_000) break; // le reste passe en premier demain
        const url = lienFacebook(l.url);
        const etat = url ? await lireAnnonce(nav, url) : "illisible";
        const echecs = etat === "illisible" ? l.fail_count + 1 : 0;
        const soldAt = etat === "vendu" ? (l.sold_at ?? new Date().toISOString()) : l.sold_at;
        if (soldAt) vendus.push(l);
        else if (echecs === 2) illisibles.push(l);
        await db
          .from("marketplace_links")
          .update({ sold_at: soldAt, fail_count: echecs, checked_at: new Date().toISOString() })
          .eq("vehicle_id", l.vehicle_id);
      }
    } finally {
      await nav.close();
    }
  }

  if (!vendus.length && !illisibles.length) {
    return NextResponse.json({ ok: true, verifies: lignes.length, envoye: false });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.MARKETPLACE_TO_EMAIL ?? "jonni@reebyauto.com";
  if (!apiKey) return NextResponse.json({ ok: false, error: "no_email_key" }, { status: 500 });

  const liste = (titre: string, items: Ligne[]) =>
    items.length
      ? `<h3>${titre}</h3><ul>${items
          .map((l) => {
            const v = l.vehicles;
            const nom = v ? `${v.year} ${v.make} ${v.model}` : "Véhicule";
            return `<li>${esc(nom)} — <a href="${esc(l.url)}">annonce</a> · <a href="https://reebyauto.com/admin/vehicule/${l.vehicle_id}">ouvrir dans l'admin</a></li>`;
          })
          .join("")}</ul>`
      : "";

  const { Resend } = await import("resend");
  const envoi = await new Resend(apiKey).emails.send({
    from: process.env.LEAD_FROM_EMAIL ?? "Reeby Auto <onboarding@resend.dev>",
    to,
    subject: vendus.length
      ? `Marketplace : ${vendus.length} véhicule(s) marqué(s) vendu(s)`
      : "Marketplace : annonce impossible à vérifier",
    html:
      liste("Marqués vendus sur Marketplace", vendus) +
      liste("Impossible à vérifier depuis 2 jours (à regarder vous-même)", illisibles),
  });
  if (envoi.error) {
    console.error("[marketplace] resend:", envoi.error);
    return NextResponse.json({ ok: false, error: "email" }, { status: 502 });
  }

  // Marqué « notifié » seulement après l'envoi : sinon on réessaie demain.
  if (vendus.length) {
    await db
      .from("marketplace_links")
      .update({ notified_at: new Date().toISOString() })
      .in("vehicle_id", vendus.map((l) => l.vehicle_id));
  }
  return NextResponse.json({ ok: true, verifies: lignes.length, envoye: true });
}
