import { MarketingNav } from "@/components/landing/nav";
import { MarketingFooter } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { UpcomingEvents } from "@/components/landing/upcoming-events";
import { Features } from "@/components/landing/features";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Testimonials } from "@/components/landing/testimonials";
import { CtaSection } from "@/components/landing/cta";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <Hero />
        <UpcomingEvents />
        <Features />
        <HowItWorks />
        <Testimonials />
        <CtaSection />
      </main>
      <MarketingFooter />
    </div>
  );
}
