"use client";

import { CLE_CONSENTEMENT } from "@/lib/analytics";

export default function RetirerConsentement({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="btn btn-secondaire"
      onClick={() => {
        try {
          localStorage.removeItem(CLE_CONSENTEMENT);
        } catch {}
        location.reload();
      }}
    >
      {label}
    </button>
  );
}
