import { submitQuizBooking } from "@/lib/quiz-submit";

export type ServiceId = "auto" | "home" | "commercial" | "bundle";

export type ServiceInfo = {
  id: ServiceId;
  name: string;
  tagline: string;
  description: string;
  fromPrice: string;
  image: string;
  imageAlt: string;
  /** Optional second photo, shown side by side (bundle). */
  image2?: string;
};

export const SERVICES: ServiceInfo[] = [
  {
    id: "auto",
    name: "Auto Detailing",
    tagline: "Mobile, at your driveway",
    description:
      "Interior deep cleans, exterior washes and full details, right in your driveway.",
    fromPrice: "From $81.99",
    image: "/images/service-incredible-interior.webp",
    imageAlt: "Car interior with red leather seats after a detail",
  },
  {
    id: "home",
    name: "Home Cleaning",
    tagline: "Recurring or one-time",
    description:
      "Deep cleans, recurring visits, move-in / move-out and Airbnb turnovers.",
    fromPrice: "From $244",
    image: "/images/service-card-home.webp",
    imageAlt: "Bright, clean living room in a client's home",
  },
  {
    id: "commercial",
    name: "Commercial Cleaning",
    tagline: "Offices, retail & more",
    description:
      "Crew size and schedule matched to your workspace, after hours if needed.",
    fromPrice: "Custom quote",
    image: "/images/service-card-commercial.webp",
    imageAlt: "Go Details cleaner wiping down a dental office front desk",
  },
  {
    id: "bundle",
    name: "Home + Auto Bundle",
    tagline: "Both in one visit",
    description:
      "Your home cleaned and your car detailed on the same day, one booking.",
    fromPrice: "Custom quote",
    image: "/images/service-card-bundle.webp",
    imageAlt: "Go Details team detailing a car in the driveway while a cleaner leaves the house",
  },
];

export function getService(id: ServiceId) {
  return SERVICES.find((s) => s.id === id)!;
}

export type Slot = { iso: string; label: string };
export type SlotDay = {
  date: string; // YYYY-MM-DD
  weekday: string;
  dayLabel: string;
  slots: (Slot & { available: boolean })[];
};

const SLOT_HOURS = [8, 10, 12, 14, 16];

/**
 * MOCK of the Google Calendar availability. Returns the next working days
 * (Mon–Sat) with 2-hour arrival windows; some are marked as taken with a
 * deterministic pattern so the UI looks realistic.
 * TODO: replace with a server route that reads free/busy from Leonardo's
 * Google Calendar (or Jobber's schedule).
 */
export async function getAvailableSlots(days = 10): Promise<SlotDay[]> {
  await new Promise((r) => setTimeout(r, 350));
  const out: SlotDay[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() + 1); // no same-day bookings

  while (out.length < days) {
    if (cursor.getDay() !== 0) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, "0");
      const d = String(cursor.getDate()).padStart(2, "0");
      const date = `${y}-${m}-${d}`;
      const seed = cursor.getDate() * 7 + cursor.getMonth();
      out.push({
        date,
        weekday: cursor.toLocaleDateString("en-US", { weekday: "short" }),
        dayLabel: cursor.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        slots: SLOT_HOURS.map((h, i) => ({
          iso: `${date}T${String(h).padStart(2, "0")}:00`,
          label: formatHour(h),
          available: (seed + i * 3) % 5 !== 0 && !(cursor.getDay() === 6 && h >= 14),
        })),
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

function formatHour(h: number) {
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:00 ${suffix}`;
}

export function formatSlot(iso: string) {
  const [date, time] = iso.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  return `${day} at ${formatHour(Number(time.slice(0, 2)))}`;
}

/**
 * Auto detailing calendar is paused in winter (Leonardo, 16/12/2026): the
 * customer sends the request without a time and the team calls to pick a day
 * that suits the weather. Comes back on its own on this date (Mountain Time).
 */
export const AUTO_CALENDAR_PAUSED_UNTIL = "2027-03-01";

export function autoCalendarPaused(now = new Date()) {
  // en-CA formats as YYYY-MM-DD, so plain string comparison works.
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/Denver" });
  return today < AUTO_CALENDAR_PAUSED_UNTIL;
}

export const WEATHER_NOTE =
  "Due to Colorado winter weather, our team will contact you shortly to confirm available days and times.";

export const TIME_TO_CONFIRM = "To be confirmed by our team (winter weather)";

/** "Tuesday, December 16 at 10 AM", or the to-be-confirmed text when no slot was picked. */
export function formatPreferredTime(slot: string) {
  return slot ? formatSlot(slot) : TIME_TO_CONFIRM;
}

export type BookingRequest = {
  service: ServiceId;
  name: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  slot: string;
  smsConsent: boolean;
  details: { label: string; value: string }[];
  estimatedTotal?: number | null;
};

/**
 * Sends the request to /api/booking, which creates the client + Request in
 * Jobber and e-mails the business. Also keeps a copy in the demo inbox
 * (localStorage) used by /dashboard.
 */
export async function submitBooking(
  req: BookingRequest,
): Promise<{ ok: true } | { ok: false; error: string }> {
  let ok = false;
  try {
    const res = await fetch("/api/booking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    ok = res.ok && Boolean((await res.json().catch(() => null))?.ok);
  } catch {
    ok = false;
  }
  if (!ok) return { ok: false, error: "not_delivered" };

  const service = getService(req.service);
  submitQuizBooking({
    quizId: `landing-${req.service}`,
    quizTitle: service.name,
    customerName: req.name,
    customerContact: [req.phone, req.email].filter(Boolean).join(" · "),
    summaryLines: [
      `Preferred time: ${formatPreferredTime(req.slot)}`,
      `Address: ${req.street}, ${req.city}, ${req.state} ${req.zip}`,
      ...req.details.map((d) => `${d.label}: ${d.value}`),
      `SMS consent: ${req.smsConsent ? "yes" : "no"}`,
    ],
    estimatedTotal: req.estimatedTotal ?? undefined,
  });
  return { ok: true };
}
