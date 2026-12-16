import { autoCalendarPaused, formatPreferredTime, getService, type ServiceId } from "@/lib/booking";
import { createRequest, ensureProperty, findOrCreateClient, jobberConfigured } from "@/lib/jobber";
import { emailConfigured, sendBookingEmail } from "@/lib/notify-email";

const SERVICE_IDS: ServiceId[] = ["auto", "home", "commercial", "bundle"];

type Row = { label: string; value: string };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function parse(body: unknown) {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const service = b.service as ServiceId;
  const name = str(b.name, 120);
  const email = str(b.email, 200);
  const phone = str(b.phone, 40);
  const street = str(b.street, 200);
  const city = str(b.city, 80);
  const state = str(b.state, 40);
  const zip = str(b.zip, 12);
  const slot = str(b.slot, 40);
  if (!SERVICE_IDS.includes(service)) return null;
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (phone.replace(/\D/g, "").length < 7 || !zip) return null;
  if (!street || !city || !state) return null;
  // Auto detailing has no calendar while the winter pause is on: no time is sent.
  const slotOptional = service === "auto" && autoCalendarPaused();
  if (!(slotOptional && !slot) && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(slot)) return null;

  const details: Row[] = Array.isArray(b.details)
    ? b.details
        .slice(0, 30)
        .map((d) => ({
          label: str((d as Row)?.label, 80),
          value: str((d as Row)?.value, 500),
        }))
        .filter((d) => d.label && d.value)
    : [];
  const est = typeof b.estimatedTotal === "number" && Number.isFinite(b.estimatedTotal)
    ? b.estimatedTotal
    : null;

  return { service, name, email, phone, street, city, state, zip, slot, details, smsConsent: b.smsConsent === true, est };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  const req = parse(body);
  if (!req) return Response.json({ ok: false, error: "invalid_request" }, { status: 400 });

  const service = getService(req.service);
  const when = formatPreferredTime(req.slot);
  const title =
    req.service === "auto"
      ? `${service.name} (website)`
      : `${service.name} Walkthrough & Estimate (website)`;

  const rows: Row[] = [
    { label: "Service", value: service.name },
    { label: "Name", value: req.name },
    { label: "Email", value: req.email },
    { label: "Phone", value: req.phone },
    { label: "Address", value: `${req.street}, ${req.city}, ${req.state} ${req.zip}` },
    { label: "Preferred time", value: when },
    ...req.details,
    ...(req.est != null ? [{ label: "Estimate shown", value: `$${req.est.toFixed(2)}` }] : []),
    { label: "SMS consent", value: req.smsConsent ? "Yes" : "No" },
  ];
  const notes = rows.map((r) => `${r.label}: ${r.value}`).join("\n");

  let jobber: { ok: boolean; url?: string; error?: string } = { ok: false, error: "not_configured" };
  if (jobberConfigured()) {
    try {
      const address = { street: req.street, city: req.city, state: req.state, zip: req.zip };
      const client = await findOrCreateClient({ ...req, address });
      let propertyId: string | undefined;
      try {
        propertyId = await ensureProperty(client.id, address);
      } catch (err) {
        // The address is still in the notes and the e-mail; don't lose the lead.
        console.error("[booking] Jobber property failed", err);
      }
      const created = await createRequest({ clientId: client.id, propertyId, title, details: notes });
      jobber = { ok: true, url: created.url };
    } catch (err) {
      console.error("[booking] Jobber failed", err);
      jobber = { ok: false, error: "jobber_failed" };
    }
  }

  let emailed = false;
  if (emailConfigured()) {
    try {
      await sendBookingEmail({
        subject: `New booking request: ${service.name} — ${req.name}`,
        replyTo: req.email,
        rows,
        footer: jobber.ok
          ? `Already in Jobber as a new Request${jobber.url ? `: ${jobber.url}` : "."} Next step: send the official quote.`
          : "⚠️ This request is NOT in Jobber (the connection failed or is not set up). Please add it manually.",
      });
      emailed = true;
    } catch (err) {
      console.error("[booking] e-mail failed", err);
    }
  }

  if (!jobber.ok && !emailed) {
    // Last resort: the full request in the server logs so it can be recovered.
    console.error("[booking] NOT DELIVERED", JSON.stringify({ title, notes }));
    return Response.json({ ok: false, error: "not_delivered" }, { status: 502 });
  }
  return Response.json({ ok: true, jobber: jobber.ok, emailed });
}
