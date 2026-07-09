"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Download, QrCode, Search, Users } from "lucide-react";
import { apiFetch, apiDownload, ApiError } from "@/lib/api-client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { GuestStatusSelect } from "@/components/event/guest-status-select";
import { DeleteGuestButton } from "@/components/event/delete-guest-button";
import { SendReminderButton } from "@/components/event/send-reminder-button";
import { formatDateTime } from "@/lib/utils";
import type { Guest } from "@/lib/types";

type GuestsResponse = { event: { id: string; title: string; slug: string }; guests: Guest[] };

function GuestListContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get("id") || "";
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || "all";

  const [data, setData] = useState<GuestsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  function refetch() {
    if (!id) return;
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status !== "all") params.set("status", status);
    apiFetch<GuestsResponse>(`/events/${id}/guests?${params.toString()}`)
      .then(setData)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load guests"));
  }

  useEffect(refetch, [id, q, status]);

  if (error) {
    return <div className="mx-auto max-w-5xl text-sm text-red-600 dark:text-red-400">{error}</div>;
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { event, guests } = data;
  const publicUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/e?slug=${event.slug}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(publicUrl)}`;

  const counts = {
    yes: guests.filter((g) => g.status === "yes").length,
    maybe: guests.filter((g) => g.status === "maybe").length,
    no: guests.filter((g) => g.status === "no").length,
    waitlist: guests.filter((g) => g.status === "waitlist").length,
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{event.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {counts.yes} yes · {counts.maybe} maybe · {counts.no} no
            {counts.waitlist > 0 && ` · ${counts.waitlist} waitlisted`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SendReminderButton eventId={event.id} />
          <button
            type="button"
            onClick={() => apiDownload(`/events/${event.id}/guests/export`, `${event.slug}-guests.csv`)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_220px]">
        <div>
          <form
            className="mb-4 flex flex-wrap gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const params = new URLSearchParams({ id });
              const newQ = String(formData.get("q") || "");
              const newStatus = String(formData.get("status") || "all");
              if (newQ) params.set("q", newQ);
              if (newStatus !== "all") params.set("status", newStatus);
              router.push(`/dashboard/events/guests?${params.toString()}`);
            }}
          >
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input name="q" defaultValue={q} placeholder="Search guests..." className="pl-9" />
            </div>
            <select
              name="status"
              defaultValue={status}
              className="h-10 rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus:border-accent"
            >
              <option value="all">All statuses</option>
              <option value="yes">Yes</option>
              <option value="maybe">Maybe</option>
              <option value="no">No</option>
              <option value="waitlist">Waitlist</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-muted px-4 text-sm font-medium text-foreground transition hover:bg-border"
            >
              Filter
            </button>
          </form>

          {guests.length === 0 ? (
            <EmptyState
              icon={Users}
              title={q || status !== "all" ? "No guests match your filters" : "No RSVPs yet"}
              description={
                q || status !== "all"
                  ? "Try a different search or status filter."
                  : "Share your event link to start collecting responses."
              }
            />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Guest</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Plus one</th>
                    <th className="px-4 py-3 font-medium">Submitted</th>
                    <th className="px-4 py-3 font-medium">Comment</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {guests.map((guest) => (
                    <tr key={guest.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{guest.name}</p>
                        <p className="text-xs text-muted-foreground">{guest.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <GuestStatusSelect guestId={guest.id} status={guest.status} onChange={refetch} />
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{guest.plusOne ? "Yes" : "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(guest.createdAt)}</td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-muted-foreground" title={guest.comment}>
                        {guest.comment || "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DeleteGuestButton guestId={guest.id} onChange={refetch} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>

        <Card className="flex h-fit flex-col items-center gap-3 p-5 text-center">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <QrCode className="h-3.5 w-3.5" /> Check-in QR
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrUrl} alt="QR code linking to the event page" width={160} height={160} className="rounded-lg border border-border" />
          <p className="text-xs text-muted-foreground">Scan to open the event page for day-of check-in.</p>
        </Card>
      </div>
    </div>
  );
}

export default function GuestListPage() {
  return (
    <Suspense>
      <GuestListContent />
    </Suspense>
  );
}
