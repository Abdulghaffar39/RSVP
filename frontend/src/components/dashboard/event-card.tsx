import { CalendarDays, MapPin, Users } from "lucide-react";
import { Card, Badge } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { EventActionsMenu } from "@/components/dashboard/event-actions-menu";
import { formatDateTime, isUpcoming } from "@/lib/utils";
import type { EventSummary } from "@/lib/types";

export function EventCard({ event, onChange }: { event: EventSummary; onChange: () => void }) {
  const isPast = !isUpcoming(event.startsAt);
  const yes = event.guests.filter((g) => g.status === "yes").length;
  const maybe = event.guests.filter((g) => g.status === "maybe").length;
  const waitlist = event.guests.filter((g) => g.status === "waitlist").length;

  const statusBadge =
    event.status === "cancelled" ? (
      <Badge variant="danger">Cancelled</Badge>
    ) : isPast ? (
      <Badge variant="muted">Past</Badge>
    ) : (
      <Badge variant="success">Upcoming</Badge>
    );

  return (
    <Card className="flex flex-col overflow-hidden sm:flex-row">
      <div
        className="h-32 w-full shrink-0 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400 sm:h-auto sm:w-40"
        style={event.coverImage ? { backgroundImage: `url(${event.coverImage})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      />
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {statusBadge}
            {waitlist > 0 && <Badge variant="warning">{waitlist} waitlisted</Badge>}
          </div>
          <h3 className="mt-2 truncate text-lg font-semibold text-foreground">{event.title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" /> {formatDateTime(event.startsAt)}
            </span>
            {event.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> {event.location}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> {yes} yes · {maybe} maybe
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ButtonLink href={`/e?slug=${event.slug}`} variant="outline" size="sm">
            View
          </ButtonLink>
          <ButtonLink href={`/dashboard/events/guests?id=${event.id}`} variant="secondary" size="sm">
            Guests
          </ButtonLink>
          <ButtonLink href={`/dashboard/events/edit?id=${event.id}`} size="sm">
            Edit
          </ButtonLink>
          <EventActionsMenu eventId={event.id} status={event.status} onChange={onChange} />
        </div>
      </div>
    </Card>
  );
}
