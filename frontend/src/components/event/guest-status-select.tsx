"use client";

import { useTransition } from "react";
import { apiFetch } from "@/lib/api-client";

const styles: Record<string, string> = {
  yes: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  maybe: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  no: "bg-red-500/15 text-red-600 dark:text-red-400",
  waitlist: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
};

export function GuestStatusSelect({
  guestId,
  status,
  onChange,
}: {
  guestId: string;
  status: string;
  onChange: () => void;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => {
        const newStatus = e.target.value;
        startTransition(async () => {
          await apiFetch(`/guests/${guestId}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status: newStatus }),
          });
          onChange();
        });
      }}
      className={`rounded-lg border-0 px-2.5 py-1 text-xs font-medium capitalize outline-none ${styles[status] ?? styles.yes} disabled:opacity-50`}
    >
      <option value="yes">Yes</option>
      <option value="maybe">Maybe</option>
      <option value="no">No</option>
      <option value="waitlist">Waitlist</option>
    </select>
  );
}
