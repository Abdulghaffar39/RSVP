import { Router } from "express";
import { db } from "../lib/db";
import { requireAuth } from "../middleware/auth.middleware";
import { eventSchema, rsvpSchema } from "../lib/validation";
import { slugify, csvEscape } from "../lib/utils";
import { incrementViewCount, getViewCounts, getViewCount } from "../lib/dynamo";
import { sendEmail, rsvpConfirmationEmail, reminderEmail } from "../lib/email";

export const eventsRouter = Router();

function parseEventBody(body: Record<string, unknown>) {
  return eventSchema.safeParse({
    title: body.title,
    description: body.description ?? "",
    location: body.location ?? "",
    startsAt: body.startsAt,
    endsAt: body.endsAt ?? "",
    coverImage: body.coverImage ?? "",
    rsvpDeadline: body.rsvpDeadline ?? "",
    maxGuests: body.maxGuests ?? "",
    allowPlusOne: Boolean(body.allowPlusOne),
    questions: Array.isArray(body.questions) ? body.questions : [],
  });
}

// ---------- Organizer (authenticated) ----------

eventsRouter.get("/", requireAuth, async (req, res) => {
  const events = await db.event.findMany({
    where: { organizerId: req.user!.userId },
    include: { guests: { select: { status: true } } },
    orderBy: { startsAt: "desc" },
  });

  const viewCounts = await getViewCounts(events.map((e) => e.id));

  res.json({
    events: events.map((e) => ({ ...e, viewCount: viewCounts[e.id] ?? 0 })),
  });
});

eventsRouter.post("/", requireAuth, async (req, res) => {
  const parsed = parseEventBody(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });

  const data = parsed.data;
  const startsAt = new Date(data.startsAt);
  if (isNaN(startsAt.getTime())) return res.status(400).json({ error: "Invalid start date/time" });

  // The JWT's signature can still verify while its userId no longer exists in
  // this database (switched DATABASE_URL to a different environment, or the
  // account was deleted) — check the organizer is real before writing the FK.
  const organizerExists = await db.user.findUnique({ where: { id: req.user!.userId }, select: { id: true } });
  if (!organizerExists) {
    return res.status(401).json({ error: "Your session refers to an account that no longer exists. Please log in again." });
  }

  const event = await db.event.create({
    data: {
      title: data.title,
      description: data.description,
      location: data.location,
      startsAt,
      endsAt: data.endsAt ? new Date(data.endsAt) : null,
      coverImage: data.coverImage || "",
      rsvpDeadline: data.rsvpDeadline ? new Date(data.rsvpDeadline) : null,
      maxGuests: data.maxGuests ? parseInt(String(data.maxGuests), 10) : null,
      allowPlusOne: data.allowPlusOne,
      slug: slugify(data.title),
      organizerId: req.user!.userId,
      questions: { create: data.questions.map((q, i) => ({ label: q.label, required: q.required, order: i })) },
    },
    include: { questions: true },
  });

  res.status(201).json({ event: { ...event, viewCount: 0 } });
});

// ---------- Public discovery feed (landing page) ----------
// Registered before "/:id" so the literal "public" segment isn't swallowed by
// the dynamic :id route.

eventsRouter.get("/public", async (_req, res) => {
  const events = await db.event.findMany({
    where: { status: "active", startsAt: { gte: new Date() } },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      location: true,
      startsAt: true,
      coverImage: true,
      guests: { select: { status: true } },
    },
    orderBy: { startsAt: "asc" },
    take: 12,
  });

  res.json({
    events: events.map((e) => ({
      ...e,
      yesCount: e.guests.filter((g) => g.status === "yes").length,
      guests: undefined,
    })),
  });
});

eventsRouter.get("/:id", requireAuth, async (req, res) => {
  const event = await db.event.findUnique({
    where: { id: String(req.params.id) },
    include: { questions: { orderBy: { order: "asc" } } },
  });
  if (!event || event.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  const viewCount = await getViewCount(event.id);
  res.json({ event: { ...event, viewCount } });
});

eventsRouter.patch("/:id", requireAuth, async (req, res) => {
  const existing = await db.event.findUnique({ where: { id: String(req.params.id) }, include: { questions: true } });
  if (!existing || existing.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  const parsed = parseEventBody(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });

  const data = parsed.data;
  const startsAt = new Date(data.startsAt);
  if (isNaN(startsAt.getTime())) return res.status(400).json({ error: "Invalid start date/time" });

  const submittedIds = new Set(data.questions.filter((q) => q.id).map((q) => q.id));
  const toDelete = existing.questions.filter((q) => !submittedIds.has(q.id)).map((q) => q.id);

  await db.$transaction([
    db.event.update({
      where: { id: existing.id },
      data: {
        title: data.title,
        description: data.description,
        location: data.location,
        startsAt,
        endsAt: data.endsAt ? new Date(data.endsAt) : null,
        coverImage: data.coverImage || "",
        rsvpDeadline: data.rsvpDeadline ? new Date(data.rsvpDeadline) : null,
        maxGuests: data.maxGuests ? parseInt(String(data.maxGuests), 10) : null,
        allowPlusOne: data.allowPlusOne,
      },
    }),
    ...(toDelete.length ? [db.customQuestion.deleteMany({ where: { id: { in: toDelete } } })] : []),
    ...data.questions.map((q, i) =>
      q.id
        ? db.customQuestion.update({ where: { id: q.id }, data: { label: q.label, required: q.required, order: i } })
        : db.customQuestion.create({ data: { label: q.label, required: q.required, order: i, eventId: existing.id } })
    ),
  ]);

  const updated = await db.event.findUnique({ where: { id: existing.id }, include: { questions: { orderBy: { order: "asc" } } } });
  const viewCount = await getViewCount(existing.id);
  res.json({ event: { ...updated, viewCount } });
});

eventsRouter.post("/:id/cancel", requireAuth, async (req, res) => {
  const existing = await db.event.findUnique({ where: { id: String(req.params.id) } });
  if (!existing || existing.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  await db.event.update({ where: { id: existing.id }, data: { status: "cancelled" } });
  res.json({ success: true });
});

eventsRouter.delete("/:id", requireAuth, async (req, res) => {
  const existing = await db.event.findUnique({ where: { id: String(req.params.id) } });
  if (!existing || existing.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  await db.event.delete({ where: { id: existing.id } });
  res.json({ success: true });
});

// ---------- Guests (nested under event, organizer-only) ----------

eventsRouter.get("/:id/guests", requireAuth, async (req, res) => {
  const event = await db.event.findUnique({
    where: { id: String(req.params.id) },
    include: { guests: { include: { answers: true }, orderBy: { createdAt: "desc" } } },
  });
  if (!event || event.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  const q = String(req.query.q || "").toLowerCase();
  const status = String(req.query.status || "all");

  const guests = event.guests.filter((g) => {
    const matchesQuery = q ? `${g.name} ${g.email}`.toLowerCase().includes(q) : true;
    const matchesStatus = status === "all" ? true : g.status === status;
    return matchesQuery && matchesStatus;
  });

  res.json({ event: { id: event.id, title: event.title, slug: event.slug }, guests });
});

eventsRouter.get("/:id/guests/export", requireAuth, async (req, res) => {
  const event = await db.event.findUnique({
    where: { id: String(req.params.id) },
    include: {
      guests: { include: { answers: true }, orderBy: { createdAt: "asc" } },
      questions: { orderBy: { order: "asc" } },
    },
  });
  if (!event || event.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  const headers = ["Name", "Email", "Status", "Plus One", "Comment", "Submitted At", ...event.questions.map((q) => q.label)];
  const rows = event.guests.map((g) => {
    const answerMap = new Map(g.answers.map((a) => [a.questionId, a.value]));
    return [
      g.name,
      g.email,
      g.status,
      g.plusOne ? "Yes" : "No",
      g.comment,
      g.createdAt.toISOString(),
      ...event.questions.map((q) => answerMap.get(q.id) || ""),
    ];
  });

  const csv = [headers, ...rows].map((row) => row.map((v) => csvEscape(String(v))).join(",")).join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${event.slug}-guests.csv"`);
  res.send(csv);
});

eventsRouter.post("/:id/send-reminder", requireAuth, async (req, res) => {
  const event = await db.event.findUnique({ where: { id: String(req.params.id) }, include: { guests: true } });
  if (!event || event.organizerId !== req.user!.userId) return res.status(404).json({ error: "Not found" });

  const eventUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/e?slug=${event.slug}`;
  await Promise.all(
    event.guests.map((g) => sendEmail(g.email, `Reminder: ${event.title}`, reminderEmail(g.name, event.title, eventUrl)))
  );

  res.json({ success: true, count: event.guests.length });
});

// ---------- Public ----------

eventsRouter.get("/by-slug/:slug", async (req, res) => {
  const event = await db.event.findUnique({
    where: { slug: String(req.params.slug) },
    include: { questions: { orderBy: { order: "asc" } }, guests: { select: { status: true } } },
  });
  if (!event) return res.status(404).json({ error: "Not found" });

  incrementViewCount(event.id).catch(() => {});

  res.json({ event });
});

eventsRouter.post("/by-slug/:slug/rsvp", async (req, res) => {
  const event = await db.event.findUnique({
    where: { slug: String(req.params.slug) },
    include: { questions: true, guests: true },
  });
  if (!event || event.status !== "active") {
    return res.status(400).json({ error: "This event is no longer accepting RSVPs." });
  }
  if (event.rsvpDeadline && new Date() > event.rsvpDeadline) {
    return res.status(400).json({ error: "The RSVP deadline for this event has passed." });
  }

  const body = req.body as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const q of event.questions) {
    answers[q.id] = String((body.answers as Record<string, string> | undefined)?.[q.id] || "");
  }

  const parsed = rsvpSchema.safeParse({
    name: body.name,
    email: body.email,
    status: body.status,
    plusOne: Boolean(body.plusOne),
    comment: body.comment ?? "",
    answers,
  });
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });

  const data = parsed.data;
  for (const q of event.questions) {
    if (q.required && !data.answers[q.id]?.trim()) {
      return res.status(400).json({ error: `Please answer: ${q.label}` });
    }
  }

  let status: string = data.status;
  if (status === "yes" && event.maxGuests != null) {
    const existingGuest = event.guests.find((g) => g.email.toLowerCase() === data.email.toLowerCase());
    const confirmedCount = event.guests
      .filter((g) => g.status === "yes" && g.id !== existingGuest?.id)
      .reduce((sum, g) => sum + (g.plusOne ? 2 : 1), 0);
    const thisCount = data.plusOne ? 2 : 1;
    if (confirmedCount + thisCount > event.maxGuests) status = "waitlist";
  }

  const guest = await db.guest.upsert({
    where: { eventId_email: { eventId: event.id, email: data.email.toLowerCase() } },
    create: {
      eventId: event.id,
      name: data.name,
      email: data.email.toLowerCase(),
      status,
      plusOne: event.allowPlusOne ? data.plusOne : false,
      comment: data.comment,
    },
    update: {
      name: data.name,
      status,
      plusOne: event.allowPlusOne ? data.plusOne : false,
      comment: data.comment,
    },
  });

  for (const q of event.questions) {
    const value = data.answers[q.id] || "";
    const existingAnswer = await db.answer.findFirst({ where: { guestId: guest.id, questionId: q.id } });
    if (existingAnswer) {
      await db.answer.update({ where: { id: existingAnswer.id }, data: { value } });
    } else if (value) {
      await db.answer.create({ data: { guestId: guest.id, questionId: q.id, value } });
    }
  }

  const eventUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/e?slug=${event.slug}`;
  await sendEmail(guest.email, `You're confirmed for ${event.title}`, rsvpConfirmationEmail(guest.name, event.title, eventUrl));

  res.status(201).json({ guestId: guest.id, status: guest.status });
});

eventsRouter.get("/by-slug/:slug/confirmation", async (req, res) => {
  const guestId = String(req.query.guest || "");
  const event = await db.event.findUnique({ where: { slug: String(req.params.slug) } });
  if (!event) return res.status(404).json({ error: "Not found" });

  const guest = guestId ? await db.guest.findUnique({ where: { id: guestId } }) : null;
  if (!guest || guest.eventId !== event.id) return res.status(404).json({ error: "Not found" });

  res.json({ event, guest });
});
