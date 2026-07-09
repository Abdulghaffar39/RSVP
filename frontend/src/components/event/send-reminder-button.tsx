"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api-client";

export function SendReminderButton({ eventId }: { eventId: string }) {
  const [pending, startTransition] = useTransition();
  const [sent, setSent] = useState<number | null>(null);

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const result = await apiFetch<{ success: boolean; count: number }>(`/events/${eventId}/send-reminder`, {
              method: "POST",
            });
            if (result?.success) setSent(result.count);
          });
        }}
      >
        <Mail className="h-3.5 w-3.5" /> {pending ? "Sending…" : "Send reminder"}
      </Button>
      {sent !== null && <span className="text-xs text-muted-foreground">Sent to {sent} guests</span>}
    </div>
  );
}
