import { ButtonLink } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function CtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-amber-500 px-8 py-16 text-center shadow-xl">
        <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Your next event deserves a better invite.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-white/80">
          Join hosts who&apos;ve ditched the spreadsheets. It&apos;s free to create your first event.
        </p>
        <div className="mt-8 flex justify-center">
          <ButtonLink href="/signup" size="lg" className="bg-white text-violet-700 hover:bg-white/90">
            Create an event <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
