const steps = [
  {
    step: "01",
    title: "Create your event",
    description: "Add the details, pick a date, drop in a cover image — takes about two minutes.",
  },
  {
    step: "02",
    title: "Share your link",
    description: "Send the unique event link anywhere: text, email, social. No app download required.",
  },
  {
    step: "03",
    title: "Watch RSVPs roll in",
    description: "Guests tap Yes, No, or Maybe. You track everything live from your dashboard.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-y border-border bg-muted/40">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Three steps to a full guest list
          </h2>
        </div>
        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.step} className="relative rounded-2xl border border-border bg-card p-7">
              <span className="text-sm font-semibold text-accent">{s.step}</span>
              <h3 className="mt-3 text-lg font-semibold text-foreground">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
