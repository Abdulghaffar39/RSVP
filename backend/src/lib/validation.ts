import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const questionSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  required: z.boolean().default(false),
});

export const eventSchema = z.object({
  title: z.string().min(1, "Title is required").max(120),
  description: z.string().max(5000).default(""),
  location: z.string().max(200).default(""),
  startsAt: z.string().min(1, "Start date/time is required"),
  endsAt: z.string().optional().or(z.literal("")),
  coverImage: z.string().optional().or(z.literal("")),
  rsvpDeadline: z.string().optional().or(z.literal("")),
  maxGuests: z.union([z.string(), z.number()]).optional().or(z.literal("")),
  allowPlusOne: z.boolean().default(true),
  questions: z.array(questionSchema).default([]),
});

export const rsvpSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Enter a valid email"),
  status: z.enum(["yes", "no", "maybe"]),
  plusOne: z.boolean().default(false),
  comment: z.string().max(1000).default(""),
  answers: z.record(z.string(), z.string()).default({}),
});

export const settingsSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  emailReminders: z.boolean().default(true),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});
