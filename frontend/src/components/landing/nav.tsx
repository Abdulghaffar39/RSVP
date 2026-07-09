import Link from "next/link";
import { CalendarHeart } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <CalendarHeart className="h-4.5 w-4.5" />
          </span>
          EventRSVP
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground transition">Features</a>
          <a href="#how-it-works" className="hover:text-foreground transition">How it works</a>
          <a href="#testimonials" className="hover:text-foreground transition">Testimonials</a>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/login"
            className="hidden text-sm font-medium text-muted-foreground hover:text-foreground transition sm:inline-block"
          >
            Log in
          </Link>
          <ButtonLink href="/signup" size="sm">
            Create an event
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
