import { Router } from "express";
import { db } from "../lib/db";
import { requireAuth } from "../middleware/auth.middleware";
import { icsContent } from "../lib/calendar";

export const guestsRouter = Router();

async function assertOwnsGuest(guestId: string, userId: string) {
  const guest = await db.guest.findUnique({ where: { id: guestId }, include: { event: true } });
  if (!guest || guest.event.organizerId !== userId) return null;
  return guest;
}

guestsRouter.patch("/:id/status", requireAuth, async (req, res) => {
  const guest = await assertOwnsGuest(String(req.params.id), req.user!.userId);
  if (!guest) return res.status(404).json({ error: "Not found" });

  const status = String(req.body.status || "");
  if (!["yes", "no", "maybe", "waitlist"].includes(status)) {
    return res.status(400).json({ error: "Invalid status" });
  }

  await db.guest.update({ where: { id: guest.id }, data: { status } });
  res.json({ success: true });
});

guestsRouter.delete("/:id", requireAuth, async (req, res) => {
  const guest = await assertOwnsGuest(String(req.params.id), req.user!.userId);
  if (!guest) return res.status(404).json({ error: "Not found" });

  await db.guest.delete({ where: { id: guest.id } });
  res.json({ success: true });
});

// Public: unauthenticated, calendar-file download keyed off an unguessable guest id.
guestsRouter.get("/:id/ics", async (req, res) => {
  const guest = await db.guest.findUnique({ where: { id: String(req.params.id) }, include: { event: true } });
  if (!guest) return res.status(404).json({ error: "Not found" });

  const event = guest.event;
  const content = icsContent(
    {
      title: event.title,
      description: event.description,
      location: event.location,
      startsAt: event.startsAt,
      endsAt: event.endsAt ?? new Date(event.startsAt.getTime() + 2 * 60 * 60 * 1000),
    },
    guest.id
  );

  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${event.slug}.ics"`);
  res.send(content);
});
