"use client";

import { useState, useTransition } from "react";
import { MoreHorizontal, Ban, Trash2 } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

export function EventActionsMenu({
  eventId,
  status,
  onChange,
}: {
  eventId: string;
  status: string;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
        aria-label="Event actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
            {status !== "cancelled" && (
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setOpen(false);
                  startTransition(async () => {
                    await apiFetch(`/events/${eventId}/cancel`, { method: "POST" });
                    onChange();
                  });
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-foreground transition hover:bg-muted disabled:opacity-50"
              >
                <Ban className="h-4 w-4" /> Cancel event
              </button>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setOpen(false);
                if (confirm("Delete this event permanently? This cannot be undone.")) {
                  startTransition(async () => {
                    await apiFetch(`/events/${eventId}`, { method: "DELETE" });
                    onChange();
                  });
                }
              }}
              className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-red-600 transition hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
            >
              <Trash2 className="h-4 w-4" /> Delete event
            </button>
          </div>
        </>
      )}
    </div>
  );
}
