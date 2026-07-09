"use client";

import { Suspense, useEffect, useState } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { CalendarDays, MapPin, Users, Clock } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatTime } from "@/lib/utils";
import { RsvpForm } from "@/components/event/rsvp-form";
import { Badge, Card } from "@/components/ui/card";
import { MarketingNav } from "@/components/landing/nav";
import { MarketingFooter } from "@/components/landing/footer";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventDetail } from "@/lib/types";

function PublicEventContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiFetch<{ event: EventDetail }>(`/events/by-slug/${slug}`)
      .then(({ event }) => {
        setEvent(event);
        document.title = `${event.title} · EventRSVP`;
      })
      .catch(() => setNotFoundState(true));
  }, [slug]);

  if (notFoundState) notFound();

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="mt-6 h-8 w-2/3" />
        <Skeleton className="mt-4 h-24 w-full" />
      </div>
    );
  }

  const guests = event.guests ?? [];
  const yes = guests.filter((g) => g.status === "yes").length;
  const maybe = guests.filter((g) => g.status === "maybe").length;
  const deadlinePassed = event.rsvpDeadline ? new Date() > new Date(event.rsvpDeadline) : false;

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <div
          className="h-56 w-full bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 sm:h-72"
          style={event.coverImage ? { backgroundImage: `url(${event.coverImage})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
        />

        <div className="mx-auto -mt-16 max-w-3xl px-6 pb-24">
          <Card className="p-6 sm:p-8">
            {event.status === "cancelled" && (
              <Badge variant="danger" className="mb-4">This event has been cancelled</Badge>
            )}
            <h1 className="text-3xl font-semibold tracking-tight text-foreground">{event.title}</h1>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" /> {formatDate(event.startsAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {formatTime(event.startsAt)}
              </span>
              {event.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> {event.location}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" /> {yes} going · {maybe} maybe
              </span>
            </div>

            {event.description && (
              <p className="mt-6 whitespace-pre-wrap text-foreground/90">{event.description}</p>
            )}

            {event.location && (
              <div className="mt-6 overflow-hidden rounded-xl border border-border">
                <iframe
                  title="Event location"
                  width="100%"
                  height="240"
                  loading="lazy"
                  className="block"
                  src={`https://www.google.com/maps?q=${encodeURIComponent(event.location)}&output=embed`}
                />
              </div>
            )}

            <div className="mt-8 border-t border-border pt-8">
              <h2 className="text-lg font-semibold text-foreground">RSVP</h2>
              {event.status === "cancelled" ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  This event has been cancelled by the host. RSVPs are no longer being accepted.
                </p>
              ) : deadlinePassed ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  The RSVP deadline for this event has passed.
                </p>
              ) : (
                <div className="mt-4">
                  <RsvpForm slug={slug} questions={event.questions} allowPlusOne={event.allowPlusOne} />
                </div>
              )}
            </div>
          </Card>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

export default function PublicEventPage() {
  return (
    <Suspense>
      <PublicEventContent />
    </Suspense>
  );
}
