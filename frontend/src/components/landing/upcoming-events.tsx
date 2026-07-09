"use client";

import { useEffect, useState } from "react";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { formatDate, formatTime } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicEventListing } from "@/lib/types";

export function UpcomingEvents() {
  const [events, setEvents] = useState<PublicEventListing[] | null>(null);

  useEffect(() => {
    apiFetch<{ events: PublicEventListing[] }>("/events/public")
      .then(({ events }) => setEvents(events))
      .catch(() => setEvents([]));
  }, []);

  if (events === null) {
    return (
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </section>
    );
  }

  if (events.length === 0) return null;

  return (
    <section id="upcoming-events" className="mx-auto max-w-6xl px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Upcoming events
        </h2>
        <p className="mt-3 text-muted-foreground">
          Browse what&apos;s happening and RSVP in a couple of taps.
        </p>
      </div>

      <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <Card key={event.id} className="flex flex-col overflow-hidden">
            <div
              className="h-36 w-full shrink-0 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400"
              style={
                event.coverImage
                  ? { backgroundImage: `url(${event.coverImage})`, backgroundSize: "cover", backgroundPosition: "center" }
                  : undefined
              }
            />
            <div className="flex flex-1 flex-col p-5">
              <h3 className="truncate text-lg font-semibold text-foreground">{event.title}</h3>
              <div className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                  {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
                </p>
                {event.location && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{event.location}</span>
                  </p>
                )}
                <p className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 shrink-0" /> {event.yesCount} going
                </p>
              </div>
              <div className="mt-5">
                <ButtonLink href={`/e?slug=${event.slug}`} size="sm" className="w-full">
                  View &amp; RSVP
                </ButtonLink>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
