"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { createSupabaseBrowser } from "@/lib/supabase/browser";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { slugify, CARROSSERIE_OPTIONS } from "@/lib/format";
import { extrairePrincipales, composerDescription } from "@/lib/description";

type Photo = {
  id: string;
  storage_path: string;
  is_primary: boolean;
  position: number;
};

type VehicleRow = {
  id?: string;
  slug?: string;
  make?: string;
  model?: string;
  year?: number;
  price?: number | null;
  mileage_km?: number | null;
  body_type?: string | null;
  transmission?: string | null;
  drivetrain?: string | null;
  fuel?: string | null;
  exterior_color?: string | null;
  interior_color?: string | null;
  description?: string | null;
  description_en?: string | null;
  status?: string;
  published?: boolean;
  featured?: boolean;
  display_order?: number;
};

function photoUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/vehicle-photos/${path}`;
}

const str = (v: unknown) => (v == null ? "" : String(v));

export default function VehicleEditor({
  vehicle,
  initialPhotos,
  initialMarketplace = "",
}: {
  vehicle: VehicleRow | null;
  initialPhotos: Photo[];
  initialMarketplace?: string;
}) {
  const router = useRouter();
  const supabase = createSupabaseBrowser();
  const vehicleId = vehicle?.id ?? null;

  const [f, setF] = useState({
    make: str(vehicle?.make),
    model: str(vehicle?.model),
    year: str(vehicle?.year ?? new Date().getFullYear()),
    price: str(vehicle?.price),
    mileage_km: str(vehicle?.mileage_km),
    body_type: str(vehicle?.body_type) || "coupe",
    transmission: str(vehicle?.transmission),
    drivetrain: str(vehicle?.drivetrain),
    fuel: str(vehicle?.fuel),
    exterior_color: str(vehicle?.exterior_color),
    interior_color: str(vehicle?.interior_color),
    description_en: str(vehicle?.description_en),
    slug: str(vehicle?.slug),
    status: str(vehicle?.status) || "available",
    published: vehicle?.published ?? true,
    featured: vehicle?.featured ?? false,
    display_order: str(vehicle?.display_order ?? 0),
  });
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  // La liste principale est rangée dans la description ; ici elle a sa case.
  const [depart] = useState(() => {
    const { reste, items } = extrairePrincipales(str(vehicle?.description));
    return { reste, liste: items.join("\n") };
  });
  const [texte, setTexte] = useState(depart.reste);
  const [liste, setListe] = useState(depart.liste);
  // Inchangé = on conserve exactement le texte d'origine.
  const descriptionFr =
    texte === depart.reste && liste === depart.liste
      ? str(vehicle?.description)
      : composerDescription(texte, liste);
  const [marketplace, setMarketplace] = useState(initialMarketplace);
  const [lienEnregistre, setLienEnregistre] = useState(initialMarketplace);
  const [msg, setMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [translating, setTranslating] = useState(false);

  const set = (k: keyof typeof f, v: string | boolean) =>
    setF((prev) => ({ ...prev, [k]: v }));

  // Traduit un texte FR -> EN via la route admin. "" si indisponible.
  async function translateFr(fr: string): Promise<string> {
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fr }),
      });
      const data = await res.json();
      return data?.ok && typeof data.text === "string" ? data.text : "";
    } catch {
      return "";
    }
  }

  async function handleTranslate() {
    if (!descriptionFr.trim()) {
      setMsg("Écrivez d'abord la description en français.");
      return;
    }
    setTranslating(true);
    setMsg(null);
    const en = await translateFr(descriptionFr);
    setTranslating(false);
    if (en) {
      set("description_en", en);
      setMsg("Traduction anglaise générée. Vérifiez au besoin, puis enregistrez.");
    } else {
      setMsg(
        "Traduction automatique indisponible pour l'instant. Le français sera affiché en anglais."
      );
    }
  }

  const nbOrNull = (s: string) => {
    const t = s.trim();
    if (t === "") return null;
    const n = parseInt(t.replace(/\s/g, ""), 10);
    return Number.isFinite(n) ? n : null;
  };

  // Lien privé (table séparée, lisible par l'admin seulement).
  async function saveLien(id: string): Promise<string | null> {
    const url = marketplace.trim();
    if (url === lienEnregistre.trim()) return null;
    const { error } = url
      ? await supabase.from("marketplace_links").upsert({
          vehicle_id: id,
          url,
          sold_at: null,
          notified_at: null,
          checked_at: null,
          fail_count: 0,
        })
      : await supabase.from("marketplace_links").delete().eq("vehicle_id", id);
    if (error) return "Véhicule enregistré, mais pas le lien Marketplace : " + error.message;
    setLienEnregistre(url);
    return null;
  }

  async function save() {
    setMsg(null);
    if (!f.make.trim() || !f.model.trim()) {
      setMsg("Marque et modèle sont requis.");
      return;
    }
    const lien = marketplace.trim();
    if (lien && !/^https:\/\/(www\.|m\.|web\.)?facebook\.com\//.test(lien)) {
      setMsg("Le lien Marketplace doit commencer par https://www.facebook.com/");
      return;
    }
    setSaving(true);
    const slug =
      f.slug.trim() || slugify(`${f.make} ${f.model} ${f.year}`);

    // Anglais : si laissé vide, on le génère automatiquement depuis le français
    // (aucune double saisie). Si la traduction échoue, on garde null (repli FR).
    let descEn = f.description_en.trim();
    if (!descEn && descriptionFr.trim()) {
      descEn = await translateFr(descriptionFr);
      if (descEn) set("description_en", descEn);
    }

    const payload = {
      slug,
      make: f.make.trim(),
      model: f.model.trim(),
      year: nbOrNull(f.year) ?? new Date().getFullYear(),
      price: nbOrNull(f.price),
      mileage_km: nbOrNull(f.mileage_km),
      body_type: f.body_type || null,
      transmission: f.transmission.trim() || null,
      drivetrain: f.drivetrain.trim() || null,
      fuel: f.fuel.trim() || null,
      exterior_color: f.exterior_color.trim() || null,
      interior_color: f.interior_color.trim() || null,
      description: descriptionFr.trim() || null,
      description_en: descEn || null,
      status: f.status,
      published: f.published,
      featured: f.featured,
      display_order: nbOrNull(f.display_order) ?? 0,
    };

    if (vehicleId) {
      const { error } = await supabase
        .from("vehicles")
        .update(payload)
        .eq("id", vehicleId);
      if (error) {
        setSaving(false);
        setMsg("Erreur : " + error.message);
        return;
      }
      const erreurLien = await saveLien(vehicleId);
      setSaving(false);
      setMsg(erreurLien ?? "Enregistré.");
      router.refresh();
    } else {
      const { data, error } = await supabase
        .from("vehicles")
        .insert(payload)
        .select("id")
        .single();
      if (error || !data) {
        setSaving(false);
        setMsg("Erreur : " + (error?.message ?? "création impossible"));
        return;
      }
      const erreurLien = await saveLien(data.id);
      setSaving(false);
      if (erreurLien) alert(erreurLien);
      router.push(`/admin/vehicule/${data.id}`);
      router.refresh();
    }
  }

  async function uploadPhotos(files: FileList | null) {
    if (!files || !vehicleId) return;
    setUploading(true);
    setMsg(null);
    const nouveaux: Photo[] = [];
    let pos = photos.length;
    for (const file of Array.from(files)) {
      try {
        const compressed = await imageCompression(file, {
          maxWidthOrHeight: 2000,
          maxSizeMB: 1.5,
          fileType: "image/webp",
          initialQuality: 0.82,
          useWebWorker: true,
        });
        const path = `${vehicleId}/${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}.webp`;
        const { error: upErr } = await supabase.storage
          .from("vehicle-photos")
          .upload(path, compressed, {
            contentType: "image/webp",
            upsert: false,
          });
        if (upErr) {
          setMsg("Upload échoué : " + upErr.message);
          continue;
        }
        const isPrimary = photos.length === 0 && nouveaux.length === 0;
        const { data, error } = await supabase
          .from("vehicle_photos")
          .insert({
            vehicle_id: vehicleId,
            storage_path: path,
            position: pos++,
            is_primary: isPrimary,
          })
          .select("id, storage_path, is_primary, position")
          .single();
        if (!error && data) nouveaux.push(data as Photo);
      } catch (e) {
        setMsg("Erreur de traitement d'image.");
      }
    }
    setPhotos((prev) => [...prev, ...nouveaux]);
    setUploading(false);
    router.refresh();
  }

  async function setPrimary(id: string) {
    if (!vehicleId) return;
    await supabase
      .from("vehicle_photos")
      .update({ is_primary: false })
      .eq("vehicle_id", vehicleId);
    await supabase
      .from("vehicle_photos")
      .update({ is_primary: true })
      .eq("id", id);
    setPhotos((prev) =>
      prev.map((p) => ({ ...p, is_primary: p.id === id }))
    );
    router.refresh();
  }

  async function deletePhoto(p: Photo) {
    await supabase.storage.from("vehicle-photos").remove([p.storage_path]);
    await supabase.from("vehicle_photos").delete().eq("id", p.id);
    setPhotos((prev) => prev.filter((x) => x.id !== p.id));
    router.refresh();
  }

  async function deleteVehicle() {
    if (!vehicleId) return;
    if (!confirm("Supprimer ce véhicule et ses photos ?")) return;
    const paths = photos.map((p) => p.storage_path);
    if (paths.length) await supabase.storage.from("vehicle-photos").remove(paths);
    await supabase.from("vehicles").delete().eq("id", vehicleId);
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="editor">
      <div className="form">
        <div className="form-grille">
          <h2 className="editor-groupe">Véhicule</h2>
          <Field label="Marque" v={f.make} on={(x) => set("make", x)} />
          <Field label="Modèle" v={f.model} on={(x) => set("model", x)} />
          <Field label="Année" v={f.year} on={(x) => set("year", x)} num />
          <Field
            label="Prix ($) — vide = « Prix sur demande »"
            v={f.price}
            on={(x) => set("price", x)}
            num
          />
          <Field
            label="Kilométrage"
            v={f.mileage_km}
            on={(x) => set("mileage_km", x)}
            num
          />
          <div className="champ">
            <label>Carrosserie</label>
            <select
              value={f.body_type}
              onChange={(e) => set("body_type", e.target.value)}
            >
              {CARROSSERIE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label>Statut</label>
            <select
              value={f.status}
              onChange={(e) => set("status", e.target.value)}
            >
              <option value="available">Disponible</option>
              <option value="reserved">Réservé</option>
              <option value="sold">Vendu</option>
            </select>
          </div>
          <Field
            label="Ordre d'affichage (0 = en premier)"
            v={f.display_order}
            on={(x) => set("display_order", x)}
            num
          />
          <h2 className="editor-groupe">Caractéristiques</h2>
          <Field
            label="Transmission"
            v={f.transmission}
            on={(x) => set("transmission", x)}
          />
          <Field
            label="Rouage (RWD, AWD…)"
            v={f.drivetrain}
            on={(x) => set("drivetrain", x)}
          />
          <Field label="Carburant" v={f.fuel} on={(x) => set("fuel", x)} />
          <Field
            label="Couleur extérieure"
            v={f.exterior_color}
            on={(x) => set("exterior_color", x)}
          />
          <Field
            label="Couleur intérieure"
            v={f.interior_color}
            on={(x) => set("interior_color", x)}
          />
          <h2 className="editor-groupe">Description</h2>
          <div className="champ champ-large">
            <label htmlFor="e-texte">
              Description — français (quelques phrases de présentation). Seul le
              texte avant le premier sous-titre s&apos;affiche sur le site.
            </label>
            <textarea
              id="e-texte"
              rows={7}
              value={texte}
              onChange={(e) => setTexte(e.target.value)}
            />
          </div>
          <div className="champ champ-large">
            <label htmlFor="e-liste">
              Caractéristiques principales — une par ligne (moteur, intérieur et
              entretien sont repris automatiquement)
            </label>
            <textarea
              id="e-liste"
              rows={7}
              value={liste}
              onChange={(e) => setListe(e.target.value)}
              placeholder={"Toit panoramique\nSièges en cuir\nCaméra de recul"}
            />
          </div>
          <div className="champ champ-large">
            <div className="editor-label-rangee">
              <label>
                Description — anglais (générée automatiquement si laissée vide)
              </label>
              <button
                type="button"
                className="editor-traduire"
                onClick={handleTranslate}
                disabled={translating}
              >
                {translating ? "Traduction…" : "⇄ Traduire depuis le français"}
              </button>
            </div>
            <textarea
              rows={7}
              value={f.description_en}
              onChange={(e) => set("description_en", e.target.value)}
              placeholder="Laissez vide : l'anglais sera généré à partir du français à l'enregistrement."
            />
          </div>
          <h2 className="editor-groupe">Facebook Marketplace (privé)</h2>
          <div className="champ champ-large">
            <label htmlFor="e-marketplace">
              Lien de l&apos;annonce — jamais affiché sur le site. Vous recevez un
              courriel à 9 h si elle est marquée vendue.
            </label>
            <input
              id="e-marketplace"
              type="url"
              value={marketplace}
              onChange={(e) => setMarketplace(e.target.value)}
              placeholder="https://www.facebook.com/share/…"
            />
          </div>
          <h2 className="editor-groupe">Visibilité</h2>
          <div className="champ champ-large editor-toggles">
            <label className="editor-check">
              <input
                type="checkbox"
                checked={f.published}
                onChange={(e) => set("published", e.target.checked)}
              />
              En ligne (visible sur le site)
            </label>
            <label className="editor-check">
              <input
                type="checkbox"
                checked={f.featured}
                onChange={(e) => set("featured", e.target.checked)}
              />
              En vedette
            </label>
          </div>
        </div>

        {msg && <p className="editor-msg">{msg}</p>}

        <div className="editor-barre">
          <button
            type="button"
            className="btn btn-primaire"
            onClick={save}
            disabled={saving}
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
          {vehicleId && (
            <button
              type="button"
              className="btn btn-secondaire editor-supprimer"
              onClick={deleteVehicle}
            >
              Supprimer le véhicule
            </button>
          )}
        </div>
      </div>

      {/* Photos */}
      <div className="editor-photos">
        <h2 className="editor-sous-titre">Photos</h2>
        {!vehicleId ? (
          <p className="editor-hint">
            Enregistrez d&apos;abord le véhicule, puis vous pourrez ajouter des
            photos.
          </p>
        ) : (
          <>
            <label className="btn btn-secondaire editor-upload">
              {uploading ? "Téléversement…" : "+ Ajouter des photos"}
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                disabled={uploading}
                onChange={(e) => uploadPhotos(e.target.files)}
              />
            </label>
            {photos.length === 0 ? (
              <p className="editor-hint">Aucune photo pour l&apos;instant.</p>
            ) : (
              <div className="editor-grille-photos">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className={`editor-photo ${p.is_primary ? "est-principale" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(p.storage_path)} alt="" />
                    {p.is_primary && (
                      <span className="editor-badge-primaire">Principale</span>
                    )}
                    <div className="editor-photo-actions">
                      {!p.is_primary && (
                        <button
                          type="button"
                          onClick={() => setPrimary(p.id)}
                        >
                          Définir principale
                        </button>
                      )}
                      <button
                        type="button"
                        className="editor-suppr-photo"
                        onClick={() => deletePhoto(p)}
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  v,
  on,
  num,
}: {
  label: string;
  v: string;
  on: (x: string) => void;
  num?: boolean;
}) {
  return (
    <div className="champ">
      <label>{label}</label>
      <input
        type="text"
        inputMode={num ? "numeric" : undefined}
        value={v}
        onChange={(e) => on(e.target.value)}
      />
    </div>
  );
}
