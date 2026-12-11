/**
 * Server-only: sends the "new booking request" e-mail to the business via
 * Resend's REST API (no SDK needed).
 *
 * Without a verified domain, Resend can only send from onboarding@resend.dev
 * to the e-mail that owns the Resend account, so create that account with the
 * inbox that should receive the bookings (Leo's).
 */

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.BOOKING_NOTIFY_EMAIL);
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendBookingEmail(input: {
  subject: string;
  replyTo?: string;
  rows: { label: string; value: string }[];
  footer?: string;
}) {
  const html = `<div style="font:15px/1.5 system-ui,sans-serif;color:#111">
<h2 style="margin:0 0 12px">${esc(input.subject)}</h2>
<table cellpadding="6" style="border-collapse:collapse">
${input.rows
  .map(
    (r) =>
      `<tr><td style="color:#666;vertical-align:top;white-space:nowrap">${esc(r.label)}</td><td><strong>${esc(r.value)}</strong></td></tr>`,
  )
  .join("\n")}
</table>
${input.footer ? `<p style="color:#666;margin-top:16px">${esc(input.footer)}</p>` : ""}
</div>`;
  const text = input.rows.map((r) => `${r.label}: ${r.value}`).join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.BOOKING_FROM_EMAIL || "Go Details Website <onboarding@resend.dev>",
      to: process.env.BOOKING_NOTIFY_EMAIL!.split(",").map((s) => s.trim()),
      reply_to: input.replyTo,
      subject: input.subject,
      html,
      text: input.footer ? `${text}\n\n${input.footer}` : text,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
}
