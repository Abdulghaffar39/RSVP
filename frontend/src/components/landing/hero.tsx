import { ButtonLink } from "@/components/ui/button";
import { ArrowRight, MapPin, Users } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center">
        <div className="h-[480px] w-[780px] rounded-full bg-gradient-to-tr from-violet-500/30 via-fuchsia-400/20 to-amber-300/20 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-6xl gap-12 px-6 pt-16 pb-24 md:grid-cols-2 md:items-center md:pt-24 md:pb-32">
        <div className="animate-fade-in-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            ✨ Now with waitlists &amp; custom questions
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            RSVPs that feel as good as the party.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            Create a beautiful event page in minutes, share one link, and watch the yeses roll in.
            No spreadsheets, no clunky forms — just a delightful way to gather your people.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <ButtonLink href="/signup" size="lg">
              Create an event <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="#features" size="lg" variant="outline">
              See how it works
            </ButtonLink>
          </div>
          <p className="mt-5 text-sm text-muted-foreground">Free to start. No credit card required.</p>
        </div>

        <div className="relative animate-fade-in-up [animation-delay:120ms]">
          <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-violet-500/10 to-amber-300/10 blur-2xl" />
          <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-black/10">
            <div className="h-36 bg-gradient-to-br from-violet-600 via-fuchsia-500 to-amber-400" />
            <div className="p-6">
              <p className="text-xs font-medium uppercase tracking-wide text-accent">Sat, Aug 22 · 7:00 PM</p>
              <h3 className="mt-1.5 text-xl font-semibold text-foreground">Rooftop Summer Send-off</h3>
              <div className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" /> The Aster, Brooklyn
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Users className="h-4 w-4" /> 48 going · 6 maybe
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-accent py-2 text-center text-sm font-medium text-accent-foreground">Yes</div>
                <div className="rounded-xl bg-muted py-2 text-center text-sm font-medium text-foreground">Maybe</div>
                <div className="rounded-xl bg-muted py-2 text-center text-sm font-medium text-foreground">No</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
