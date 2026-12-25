import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { ADMIN_USER_ID } from "@/lib/admin";
import SignOutButton from "@/components/admin/SignOutButton";
import AdminListe from "@/components/admin/AdminListe";

export const metadata: Metadata = {
  title: "Admin · Reeby Auto",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || user.id !== ADMIN_USER_ID) redirect("/admin/connexion");

  const { data: vehicules } = await supabase
    .from("vehicles")
    .select("id, make, model, year, price, mileage_km, status, published, vehicle_photos(storage_path, is_primary, position)")
    .order("display_order", { ascending: true });

  return (
    <div className="contenu admin">
      <header className="admin-tete" data-ghost="Admin">
        <div>
          <h1 className="admin-titre display">Inventaire</h1>
          <p className="admin-compte">{vehicules?.length ?? 0} véhicules</p>
        </div>
        <div className="admin-actions">
          <Link href="/admin/nouveau" className="btn btn-primaire">
            + Nouveau véhicule
          </Link>
          <SignOutButton />
        </div>
      </header>

      <AdminListe vehicules={vehicules ?? []} />
    </div>
  );
}
