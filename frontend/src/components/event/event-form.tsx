"use client";

import { useRef, useState } from "react";
import { Plus, Trash2, ImagePlus, X, Loader2 } from "lucide-react";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { downscaleImageFile } from "@/lib/utils";
import { uploadCoverImage, ApiError } from "@/lib/api-client";

type Question = { id?: string; label: string; required: boolean };

export type EventFormValues = {
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  coverImage: string;
  rsvpDeadline: string;
  maxGuests: string;
  allowPlusOne: boolean;
  questions: Question[];
};

export type EventPayload = Omit<EventFormValues, "maxGuests"> & { maxGuests: string };

const emptyValues: EventFormValues = {
  title: "",
  description: "",
  location: "",
  startsAt: "",
  endsAt: "",
  coverImage: "",
  rsvpDeadline: "",
  maxGuests: "",
  allowPlusOne: true,
  questions: [],
};

export function EventForm({
  onSubmit,
  defaultValues,
  submitLabel,
}: {
  onSubmit: (payload: EventPayload) => Promise<void>;
  defaultValues?: Partial<EventFormValues>;
  submitLabel: string;
}) {
  const values = { ...emptyValues, ...defaultValues };
  const [coverImage, setCoverImage] = useState(values.coverImage);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [questions, setQuestions] = useState<Question[]>(values.questions);
  const [location, setLocation] = useState(values.location);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleFile(file: File) {
    const downscaled = await downscaleImageFile(file);
    setCoverFile(downscaled);
    setCoverImage(URL.createObjectURL(downscaled));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    // Read the form before any `await` — `e.currentTarget` is nulled out by the
    // browser once the event finishes dispatching, which happens as soon as this
    // handler hits its first await (e.g. the cover image upload below).
    const formData = new FormData(e.currentTarget);
    try {
      let finalCoverImage = values.coverImage;
      if (coverFile) {
        finalCoverImage = await uploadCoverImage(coverFile);
      } else if (coverImage === "") {
        finalCoverImage = "";
      }

      await onSubmit({
        title: String(formData.get("title") || ""),
        description: String(formData.get("description") || ""),
        location,
        startsAt: String(formData.get("startsAt") || ""),
        endsAt: String(formData.get("endsAt") || ""),
        coverImage: finalCoverImage,
        rsvpDeadline: String(formData.get("rsvpDeadline") || ""),
        maxGuests: String(formData.get("maxGuests") || ""),
        allowPlusOne: formData.get("allowPlusOne") === "on",
        questions,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
      )}

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Cover image</h2>
        <div
          onClick={() => fileInputRef.current?.click()}
          className="relative flex h-40 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted/50 transition hover:border-accent"
          style={coverImage ? { backgroundImage: `url(${coverImage})`, backgroundSize: "cover", backgroundPosition: "center", borderStyle: "solid" } : undefined}
        >
          {!coverImage && (
            <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
              <ImagePlus className="h-6 w-6" />
              <span className="text-sm">Click to upload a cover image</span>
            </div>
          )}
          {coverImage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCoverImage("");
                setCoverFile(null);
              }}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Basics</h2>
        <div>
          <Label htmlFor="title">Event title</Label>
          <Input id="title" name="title" defaultValue={values.title} placeholder="Rooftop Summer Send-off" required />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" name="description" defaultValue={values.description} rows={4} placeholder="Tell your guests what to expect..." />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Date &amp; location</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="startsAt">Starts</Label>
            <Input id="startsAt" name="startsAt" type="datetime-local" defaultValue={values.startsAt} required />
          </div>
          <div>
            <Label htmlFor="endsAt">Ends (optional)</Label>
            <Input id="endsAt" name="endsAt" type="datetime-local" defaultValue={values.endsAt} />
          </div>
        </div>
        <div>
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            name="location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="123 Main St, Brooklyn, NY"
          />
        </div>
        {location.trim().length > 2 && (
          <div className="overflow-hidden rounded-xl border border-border">
            <iframe
              title="Location preview"
              width="100%"
              height="220"
              loading="lazy"
              className="block"
              src={`https://www.google.com/maps?q=${encodeURIComponent(location)}&output=embed`}
            />
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">RSVP settings</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="rsvpDeadline">RSVP deadline (optional)</Label>
            <Input id="rsvpDeadline" name="rsvpDeadline" type="datetime-local" defaultValue={values.rsvpDeadline} />
          </div>
          <div>
            <Label htmlFor="maxGuests">Max guests (optional)</Label>
            <Input id="maxGuests" name="maxGuests" type="number" min={1} defaultValue={values.maxGuests} placeholder="No limit" />
          </div>
        </div>
        <label className="flex items-center gap-2.5 text-sm text-foreground">
          <input type="checkbox" name="allowPlusOne" defaultChecked={values.allowPlusOne} className="h-4 w-4 rounded border-border accent-[var(--accent)]" />
          Allow guests to bring a plus-one
        </label>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Custom questions</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setQuestions((qs) => [...qs, { label: "", required: false }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add question
          </Button>
        </div>
        {questions.length === 0 && (
          <p className="text-sm text-muted-foreground">
            e.g. &ldquo;Any dietary restrictions?&rdquo; — guests will answer these when they RSVP.
          </p>
        )}
        <div className="space-y-3">
          {questions.map((q, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-border p-3">
              <Input
                value={q.label}
                onChange={(e) =>
                  setQuestions((qs) => qs.map((qq, idx) => (idx === i ? { ...qq, label: e.target.value } : qq)))
                }
                placeholder="Question"
                className="flex-1"
              />
              <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={q.required}
                  onChange={(e) =>
                    setQuestions((qs) => qs.map((qq, idx) => (idx === i ? { ...qq, required: e.target.checked } : qq)))
                  }
                  className="h-3.5 w-3.5 rounded border-border accent-[var(--accent)]"
                />
                Required
              </label>
              <button
                type="button"
                onClick={() => setQuestions((qs) => qs.filter((_, idx) => idx !== i))}
                className="shrink-0 text-muted-foreground hover:text-red-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end gap-3 border-t border-border pt-6">
        <Button type="submit" disabled={pending} size="lg">
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
