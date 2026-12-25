import Link from "next/link";
import { formatPrix, formatKm } from "@/lib/format";
import { primaryPhotoUrl, sizedPhotoUrl, type VehiclePhoto } from "@/lib/photos";

const STATUTS: Record<string, string> = {
  available: "Disponible",
  reserved: "Réservé",
  sold: "Vendu",
};

export type LigneAdmin = {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number | null;
  mileage_km: number | null;
  status: string;
  published: boolean;
  vehicle_photos?: VehiclePhoto[] | null;
};

export default function AdminListe({ vehicules }: { vehicules: LigneAdmin[] }) {
  if (vehicules.length === 0) {
    return <p className="vehicules-vide">Aucun véhicule. Ajoutez-en un.</p>;
  }
  return (
    <div className="admin-liste">
      {vehicules.map((v) => {
        const photo = sizedPhotoUrl(primaryPhotoUrl(v.vehicle_photos), 240, 70);
        return (
          <Link key={v.id} href={`/admin/vehicule/${v.id}`} className="admin-ligne">
            <span className="admin-vignette">
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" loading="lazy" />
              )}
            </span>
            <span className="admin-veh">
              <strong>
                {v.year} {v.make} {v.model}
              </strong>
              <em>{formatKm(v.mileage_km)}</em>
            </span>
            <span className="admin-prix">{formatPrix(v.price)}</span>
            <span className="admin-etats">
              <span className={`admin-statut admin-statut--${v.status}`}>
                {STATUTS[v.status] ?? v.status}
              </span>
              {!v.published && <span className="admin-statut">Hors ligne</span>}
            </span>
            <span className="admin-modifier">Modifier</span>
          </Link>
        );
      })}
    </div>
  );
}
