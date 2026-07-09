import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const from = process.env.EMAIL_FROM || "EventRSVP <onboarding@resend.dev>";

export async function sendEmail(to: string, subject: string, html: string) {
  if (!resend) {
    console.log(`[email:stub] to=${to} subject="${subject}"\n${html}`);
    return { stubbed: true };
  }
  return resend.emails.send({ from, to, subject, html });
}

export function rsvpConfirmationEmail(guestName: string, eventTitle: string, eventUrl: string) {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>You're on the list, ${guestName}!</h2>
      <p>Your RSVP for <strong>${eventTitle}</strong> has been received.</p>
      <p><a href="${eventUrl}">View event details</a></p>
    </div>
  `;
}

export function reminderEmail(guestName: string, eventTitle: string, eventUrl: string) {
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>Reminder: ${eventTitle}</h2>
      <p>Hi ${guestName}, just a friendly reminder about the upcoming event.</p>
      <p><a href="${eventUrl}">View event details</a></p>
    </div>
  `;
}
