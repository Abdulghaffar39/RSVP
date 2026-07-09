import {
  Sparkles,
  ListChecks,
  Users2,
  Mail,
  QrCode,
  BarChart3,
} from "lucide-react";

const features = [
  {
    icon: Sparkles,
    title: "Gorgeous event pages",
    description: "Every event gets a shareable page with your cover image, details, and map — no design skills needed.",
  },
  {
    icon: ListChecks,
    title: "Custom RSVP questions",
    description: "Ask about dietary restrictions, plus-ones, or anything else you need to know before the big day.",
  },
  {
    icon: Users2,
    title: "Guest list management",
    description: "See every response in real time, filter by status, and export your list to CSV whenever you need it.",
  },
  {
    icon: Mail,
    title: "Reminders that send themselves",
    description: "Confirmation emails go out automatically, and reminders are one click away.",
  },
  {
    icon: QrCode,
    title: "QR check-in",
    description: "Generate a scannable QR code for day-of check-in — no extra app required.",
  },
  {
    icon: BarChart3,
    title: "Simple analytics",
    description: "Track views versus RSVPs so you know exactly how your invite is performing.",
  },
];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Everything you need to host well
        </h2>
        <p className="mt-3 text-muted-foreground">
          From the first invite to the final headcount, EventRSVP handles the busywork.
        </p>
      </div>

      <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div
            key={f.title}
            className="group rounded-2xl border border-border bg-card p-6 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent transition group-hover:scale-105">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold text-foreground">{f.title}</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">{f.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
