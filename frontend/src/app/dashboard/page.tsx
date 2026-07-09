"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Users, Eye, PlusCircle } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { isUpcoming } from "@/lib/utils";
import type { EventSummary } from "@/lib/types";
import { StatTile } from "@/components/dashboard/stat-tile";
import { EventCard } from "@/components/dashboard/event-card";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  function refetch() {
    apiFetch<{ events: EventSummary[] }>("/events")
      .then(({ events }) => setEvents(events))
      .catch(() => setError("Couldn't load your events. Please refresh the page."));
  }

  useEffect(refetch, []);

  if (error) {
    return <div className="mx-auto max-w-5xl text-sm text-red-600 dark:text-red-400">{error}</div>;
  }

  if (!events) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const upcoming = events.filter((e) => isUpcoming(e.startsAt) && e.status === "active");
  const totalGuests = events.reduce((sum, e) => sum + e.guests.filter((g) => g.status === "yes").length, 0);
  const totalViews = events.reduce((sum, e) => sum + e.viewCount, 0);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Your events</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage and track every event you&apos;re hosting.</p>
        </div>
        <ButtonLink href="/dashboard/events/new">
          <PlusCircle className="h-4 w-4" /> New event
        </ButtonLink>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatTile icon={CalendarDays} label="Upcoming events" value={upcoming.length} />
        <StatTile icon={Users} label="Confirmed guests" value={totalGuests} />
        <StatTile icon={Eye} label="Total page views" value={totalViews} />
      </div>

      <div className="mt-8 space-y-4">
        {events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No events yet"
            description="Create your first event and get a beautiful shareable page in minutes."
            action={
              <ButtonLink href="/dashboard/events/new">
                <PlusCircle className="h-4 w-4" /> Create your first event
              </ButtonLink>
            }
          />
        ) : (
          events.map((event) => <EventCard key={event.id} event={event} onChange={refetch} />)
        )}
      </div>
    </div>
  );
}
