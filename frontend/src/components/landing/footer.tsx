import Link from "next/link";
import { CalendarHeart } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm text-muted-foreground sm:flex-row">
        <Link href="/" className="flex items-center gap-2 font-semibold text-foreground">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <CalendarHeart className="h-4 w-4" />
          </span>
          EventRSVP
        </Link>
        <p>© {new Date().getFullYear()} EventRSVP. Built for people who throw great parties.</p>
      </div>
    </footer>
  );
}
