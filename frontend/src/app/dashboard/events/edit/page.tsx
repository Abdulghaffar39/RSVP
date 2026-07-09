"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EventForm, type EventPayload } from "@/components/event/event-form";
import { apiFetch, ApiError } from "@/lib/api-client";
import { toDatetimeLocal } from "@/lib/format-input-date";
import { CopyLinkButton } from "@/components/event/copy-link-button";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventDetail } from "@/lib/types";

function EditEventContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") || "";
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ event: EventDetail }>(`/events/${id}`)
      .then(({ event }) => setEvent(event))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load this event"));
  }, [id]);

  async function handleSubmit(payload: EventPayload) {
    const { event: updated } = await apiFetch<{ event: EventDetail }>(`/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setEvent(updated);
  }

  if (error) {
    return <div className="mx-auto max-w-2xl text-sm text-red-600 dark:text-red-400">{error}</div>;
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const publicUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/e?slug=${event.slug}`;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Edit event</h1>
          <p className="mt-1 text-sm text-muted-foreground">{event.viewCount} views so far</p>
        </div>
        <div className="flex items-center gap-2">
          <CopyLinkButton url={publicUrl} />
          <ButtonLink href={`/dashboard/events/guests?id=${event.id}`} variant="outline" size="sm">
            View guests
          </ButtonLink>
        </div>
      </div>
      <div className="mt-8">
        <EventForm
          key={event.id}
          onSubmit={handleSubmit}
          submitLabel="Save changes"
          defaultValues={{
            title: event.title,
            description: event.description,
            location: event.location,
            startsAt: toDatetimeLocal(event.startsAt),
            endsAt: toDatetimeLocal(event.endsAt),
            coverImage: event.coverImage,
            rsvpDeadline: toDatetimeLocal(event.rsvpDeadline),
            maxGuests: event.maxGuests ? String(event.maxGuests) : "",
            allowPlusOne: event.allowPlusOne,
            questions: event.questions.map((q) => ({ id: q.id, label: q.label, required: q.required })),
          }}
        />
      </div>
    </div>
  );
}

export default function EditEventPage() {
  return (
    <Suspense>
      <EditEventContent />
    </Suspense>
  );
}
