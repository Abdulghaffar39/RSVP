"use client";

import { useRouter } from "next/navigation";
import { EventForm, type EventPayload } from "@/components/event/event-form";
import { apiFetch } from "@/lib/api-client";
import type { EventDetail } from "@/lib/types";

export default function NewEventPage() {
  const router = useRouter();

  async function handleSubmit(payload: EventPayload) {
    await apiFetch<{ event: EventDetail }>("/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    router.push("/dashboard");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold text-foreground">Create an event</h1>
      <p className="mt-1 text-sm text-muted-foreground">Fill in the details — you can always edit this later.</p>
      <div className="mt-8">
        <EventForm onSubmit={handleSubmit} submitLabel="Create event" />
      </div>
    </div>
  );
}
