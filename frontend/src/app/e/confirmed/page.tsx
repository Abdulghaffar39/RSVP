"use client";

import { Suspense, useEffect, useState } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { CheckCircle2, Download, Calendar } from "lucide-react";
import { apiFetch, API_URL } from "@/lib/api-client";
import { formatDate, formatTime } from "@/lib/utils";
import { googleCalendarUrl, outlookCalendarUrl } from "@/lib/calendar";
import { Card, Badge } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { MarketingNav } from "@/components/landing/nav";
import { MarketingFooter } from "@/components/landing/footer";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventDetail, Guest } from "@/lib/types";

const statusCopy: Record<string, string> = {
  yes: "You're on the list!",
  maybe: "Thanks for letting us know!",
  no: "Thanks for the update.",
  waitlist: "You're on the waitlist!",
};

function ConfirmedContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";
  const guestId = searchParams.get("guest") || "";
  const [data, setData] = useState<{ event: EventDetail; guest: Guest } | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);

  useEffect(() => {
    if (!slug || !guestId) return;
    apiFetch<{ event: EventDetail; guest: Guest }>(
      `/events/by-slug/${slug}/confirmation?guest=${guestId}`
    )
      .then(setData)
      .catch(() => setNotFoundState(true));
  }, [slug, guestId]);

  if (notFoundState) notFound();

  if (!data) {
    return (
      <div className="mx-auto max-w-md px-6 py-24">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { event, guest } = data;
  const endsAt = event.endsAt ? new Date(event.endsAt) : new Date(new Date(event.startsAt).getTime() + 2 * 60 * 60 * 1000);
  const calEvent = {
    title: event.title,
    description: event.description,
    location: event.location,
    startsAt: new Date(event.startsAt),
    endsAt,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <Card className="w-full max-w-md p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold text-foreground">{statusCopy[guest.status] ?? "RSVP received"}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Your response for <strong className="text-foreground">{event.title}</strong> has been recorded.
          </p>

          {guest.status === "waitlist" && (
            <Badge variant="warning" className="mt-4">This event is at capacity — we&apos;ll email you if a spot opens up</Badge>
          )}

          <div className="mt-6 rounded-xl bg-muted/60 p-4 text-left text-sm text-muted-foreground">
            <p className="font-medium text-foreground">{formatDate(event.startsAt)}</p>
            <p>{formatTime(event.startsAt)}</p>
            {event.location && <p className="mt-1">{event.location}</p>}
          </div>

          {guest.status !== "no" && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Add to calendar</p>
              <div className="flex flex-wrap justify-center gap-2">
                <a
                  href={googleCalendarUrl(calEvent)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <Calendar className="h-3.5 w-3.5" /> Google
                </a>
                <a
                  href={outlookCalendarUrl(calEvent)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <Calendar className="h-3.5 w-3.5" /> Outlook
                </a>
                <a
                  href={`${API_URL}/guests/${guest.id}/ics`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5" /> Apple / .ics
                </a>
              </div>
            </div>
          )}

          <div className="mt-8">
            <ButtonLink href={`/e?slug=${slug}`} variant="outline" size="sm">
              Back to event
            </ButtonLink>
          </div>
        </Card>
      </main>
      <MarketingFooter />
    </div>
  );
}

export default function ConfirmedPage() {
  return (
    <Suspense>
      <ConfirmedContent />
    </Suspense>
  );
}
