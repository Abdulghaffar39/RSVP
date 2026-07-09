import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const organizer = await db.user.upsert({
    where: { email: "demo@eventrsvp.app" },
    update: {},
    create: {
      name: "Jamie Rivera",
      email: "demo@eventrsvp.app",
      passwordHash,
    },
  });

  const now = new Date();
  const inDays = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

  const upcoming = await db.event.upsert({
    where: { slug: "rooftop-summer-send-off-demo1" },
    update: {},
    create: {
      slug: "rooftop-summer-send-off-demo1",
      title: "Rooftop Summer Send-off",
      description: "One last rooftop gathering before summer wraps up. Drinks, snacks, and good views included.",
      location: "The Aster, 123 Skyline Ave, Brooklyn, NY",
      startsAt: inDays(21),
      endsAt: new Date(inDays(21).getTime() + 3 * 60 * 60 * 1000),
      maxGuests: 60,
      allowPlusOne: true,
      organizerId: organizer.id,
      questions: {
        create: [
          { label: "Any dietary restrictions?", required: false, order: 0 },
          { label: "What song should we add to the playlist?", required: false, order: 1 },
        ],
      },
    },
  });

  const past = await db.event.upsert({
    where: { slug: "spring-game-night-demo2" },
    update: {},
    create: {
      slug: "spring-game-night-demo2",
      title: "Spring Game Night",
      description: "Board games, card games, and pizza.",
      location: "142 Maple St, Apt 4B, Austin, TX",
      startsAt: inDays(-14),
      endsAt: new Date(inDays(-14).getTime() + 4 * 60 * 60 * 1000),
      allowPlusOne: true,
      organizerId: organizer.id,
    },
  });

  const guestData = [
    { name: "Alex Chen", email: "alex@example.com", status: "yes", plusOne: true, comment: "Bringing dessert!" },
    { name: "Sam Patel", email: "sam@example.com", status: "yes", plusOne: false, comment: "" },
    { name: "Morgan Lee", email: "morgan@example.com", status: "maybe", plusOne: false, comment: "Might have a work thing" },
    { name: "Taylor Kim", email: "taylor@example.com", status: "no", plusOne: false, comment: "Out of town, sorry!" },
  ];

  for (const g of guestData) {
    await db.guest.upsert({
      where: { eventId_email: { eventId: upcoming.id, email: g.email } },
      update: {},
      create: { ...g, eventId: upcoming.id },
    });
  }

  await db.guest.upsert({
    where: { eventId_email: { eventId: past.id, email: "jordan@example.com" } },
    update: {},
    create: { name: "Jordan Blake", email: "jordan@example.com", status: "yes", plusOne: false, comment: "", eventId: past.id },
  });

  console.log("Seed complete. Demo login: demo@eventrsvp.app / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
