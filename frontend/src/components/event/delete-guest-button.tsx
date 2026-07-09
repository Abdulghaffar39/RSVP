"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

export function DeleteGuestButton({ guestId, onChange }: { guestId: string; onChange: () => void }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm("Remove this guest from the list?")) return;
        startTransition(async () => {
          await apiFetch(`/guests/${guestId}`, { method: "DELETE" });
          onChange();
        });
      }}
      className="text-muted-foreground transition hover:text-red-500 disabled:opacity-50"
      aria-label="Remove guest"
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}
