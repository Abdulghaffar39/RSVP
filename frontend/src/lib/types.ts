export type Question = { id: string; label: string; required: boolean; order: number };

export type Guest = {
  id: string;
  name: string;
  email: string;
  status: string;
  plusOne: boolean;
  comment: string;
  createdAt: string;
  eventId: string;
  answers?: { id: string; value: string; questionId: string }[];
};

export type EventSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  coverImage: string;
  rsvpDeadline: string | null;
  maxGuests: number | null;
  allowPlusOne: boolean;
  status: string;
  viewCount: number;
  guests: { status: string }[];
};

export type EventDetail = Omit<EventSummary, "guests"> & {
  questions: Question[];
  guests?: { status: string }[];
};

export type PublicEventListing = {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  startsAt: string;
  coverImage: string;
  yesCount: number;
};
