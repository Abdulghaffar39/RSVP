"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Question = { id: string; label: string; required: boolean };

export function RsvpForm({
  slug,
  questions,
  allowPlusOne,
}: {
  slug: string;
  questions: Question[];
  allowPlusOne: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"yes" | "maybe" | "no">("yes");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData(e.currentTarget);
    const answers: Record<string, string> = {};
    for (const q of questions) {
      answers[q.id] = String(formData.get(`question_${q.id}`) || "");
    }

    try {
      const { guestId } = await apiFetch<{ guestId: string }>(`/events/by-slug/${slug}/rsvp`, {
        method: "POST",
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          status,
          plusOne: formData.get("plusOne") === "on",
          comment: formData.get("comment") || "",
          answers,
        }),
      });
      router.push(`/e/confirmed?slug=${slug}&guest=${guestId}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      <div>
        <Label>Will you be attending?</Label>
        <div className="grid grid-cols-3 gap-2">
          {(["yes", "maybe", "no"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={
                "rounded-xl py-2.5 text-sm font-medium capitalize transition " +
                (status === s
                  ? "bg-accent text-accent-foreground"
                  : "bg-muted text-foreground hover:bg-border")
              }
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" required placeholder="Jamie Rivera" />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" required placeholder="you@example.com" />
        </div>
      </div>

      {allowPlusOne && status !== "no" && (
        <label className="flex items-center gap-2.5 text-sm text-foreground">
          <input type="checkbox" name="plusOne" className="h-4 w-4 rounded border-border accent-[var(--accent)]" />
          I&apos;m bringing a plus-one
        </label>
      )}

      {status !== "no" &&
        questions.map((q) => (
          <div key={q.id}>
            <Label htmlFor={`question_${q.id}`}>
              {q.label} {q.required && <span className="text-red-500">*</span>}
            </Label>
            <Input id={`question_${q.id}`} name={`question_${q.id}`} required={q.required} />
          </div>
        ))}

      <div>
        <Label htmlFor="comment">Message for the host (optional)</Label>
        <Textarea id="comment" name="comment" rows={3} placeholder="Can't wait!" />
      </div>

      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Submit RSVP
      </Button>
    </form>
  );
}
