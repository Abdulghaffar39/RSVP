const quotes = [
  {
    quote: "We replaced three different tools with EventRSVP for our annual reunion. Guests actually enjoy RSVPing now.",
    name: "Maya R.",
    role: "Community organizer",
  },
  {
    quote: "The custom questions feature alone saved me hours of back-and-forth emails about dietary restrictions.",
    name: "Devon L.",
    role: "Wedding planner",
  },
  {
    quote: "Setup took less time than writing the invite text. Our guest list stayed perfectly organized.",
    name: "Priya S.",
    role: "Startup founder",
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="mx-auto max-w-6xl px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Loved by hosts everywhere
        </h2>
      </div>
      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {quotes.map((q) => (
          <figure key={q.name} className="rounded-2xl border border-border bg-card p-6">
            <blockquote className="text-sm leading-relaxed text-foreground">“{q.quote}”</blockquote>
            <figcaption className="mt-4 text-sm">
              <span className="font-medium text-foreground">{q.name}</span>
              <span className="text-muted-foreground"> · {q.role}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
