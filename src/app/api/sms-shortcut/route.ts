/**
 * SMS bot endpoint for the iPhone Shortcuts automation on the business phone.
 * Guide: docs/BOT-SMS-ATALHO.md
 *
 * POST, JSON body, header "Authorization: Bearer <SMS_SHORTCUT_SECRET>":
 *   { "from": "<sender>", "text": "<message>" }   → reply as plain text ("" = send nothing)
 *   { "action": "pause", "from": "<sender>", "hours": 24 } → bot quiet in that thread
 *   { "action": "resume", "from": "<sender>" }    → bot answers that thread again
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { replyToText } from "@/lib/sms-bot";
import {
  claimOnce,
  getBotSwitch,
  getReplyDelay,
  getState,
  isPaused,
  smsStoreIsPersistent,
  turnBotOff,
  turnBotOn,
  updateState,
} from "@/lib/sms-store";

export const maxDuration = 60;

const OPT_OUT = /^\s*(stop|stopall|unsubscribe|cancel|end|quit)\s*[.!]*\s*$/i;
const OPT_IN = /^\s*(start|unstop)\s*[.!]*\s*$/i;

/**
 * The shortcut texts back whatever body it gets, so errors keep their status
 * code but always have an EMPTY body: a customer must never receive "unauthorized".
 */
const text = (body: string, status = 200) =>
  new Response(status === 200 ? body : "", {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...(status === 200 ? {} : { "X-Error": body }) },
  });

/** Tolerates a value pasted with spaces/newlines or with the "NAME=" prefix. */
const configuredSecret = () =>
  (process.env.SMS_SHORTCUT_SECRET ?? "").trim().replace(/^SMS_SHORTCUT_SECRET\s*=\s*/, "").trim();

function authorized(request: Request, body: Record<string, unknown>) {
  const secret = configuredSecret();
  if (secret.length < 16) return false;
  const header = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
  const given = header || (typeof body.key === "string" ? body.key : "");
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** "+1 (970) 555-0100" → "+19705550100"; a contact name → "contact:jane doe". */
function conversationId(from: string) {
  const digits = from.replace(/\D/g, "");
  if (digits.length >= 7 && !/[a-z]/i.test(from.replace(/^tel:/i, ""))) {
    if (digits.length === 10) return `+1${digits}`;
    return `+${digits}`;
  }
  return `contact:${from.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

/**
 * Shortcuts may send a variable as a string, a number, a list or a dictionary
 * (a contact), so flatten whatever arrives into plain text.
 */
function flatten(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return v.map(flatten).filter(Boolean).join(", ");
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of ["phoneNumber", "phone", "number", "value", "address", "email", "name", "text", "content"]) {
      const f = flatten(o[k]);
      if (f) return f;
    }
    return Object.values(o).map(flatten).find(Boolean) ?? "";
  }
  return "";
}
const str = (v: unknown, max: number) => flatten(v).trim().slice(0, max);

const mountain = (d: Date) =>
  d.toLocaleString("en-US", { timeZone: "America/Denver", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Shape of a rejected body for the logs: keys and value types, never the content. */
const shape = (body: Record<string, unknown>) =>
  Object.entries(body).map(([k, v]) => `${k}:${Array.isArray(v) ? "array" : typeof v}`).join(" ");

export async function GET() {
  return Response.json({
    ok: true,
    configured: {
      secret: configuredSecret().length >= 16,
      openai: Boolean(process.env.OPENAI_API_KEY),
      memory: smsStoreIsPersistent ? "redis" : "in-memory (not for production)",
    },
  });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  const raw = await request.text();
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    // Shortcuts sometimes posts the fields as a form instead of JSON.
    const form = new URLSearchParams(raw);
    body = Object.fromEntries(form.entries());
    if (!Object.keys(body).length || raw.trimStart().startsWith("{")) {
      console.warn("sms-shortcut: invalid body", request.headers.get("content-type"), raw.length);
      return text("invalid_json", 400);
    }
  }
  if (!body || typeof body !== "object") return text("invalid_json", 400);
  // Keys typed on the iPhone can carry a stray space or capital ("from ", "Text").
  body = Object.fromEntries(Object.entries(body).map(([k, v]) => [k.trim().toLowerCase(), v]));
  if (!authorized(request, body)) return text("unauthorized", 401);

  const from = str(body.from, 120);
  const message = str(body.text, 2000);
  const action = str(body.action, 20).toLowerCase().replace(/[\s-]+/g, "_");

  // One switch for every conversation: Leo's "Bot OFF" / "Bot ON" buttons.
  if (["off", "bot_off", "pause_all"].includes(action)) {
    const hours = Number(body.hours) > 0 ? Number(body.hours) : undefined;
    const until = await turnBotOff(hours);
    return text(hours ? `Bot OFF for everyone until ${mountain(until)}.` : "Bot OFF for everyone until you turn it back on.");
  }
  if (["on", "bot_on", "resume_all"].includes(action)) {
    await turnBotOn();
    return text("Bot ON: answering texts again.");
  }
  if (action === "status") {
    const sw = await getBotSwitch();
    return text(sw.on ? "Bot is ON." : `Bot is OFF until ${mountain(sw.until!)}.`);
  }

  if (!from) {
    console.warn("sms-shortcut: missing from", request.headers.get("content-type"), shape(body));
    return text("missing_from", 400);
  }
  const id = conversationId(from);

  if (action === "pause") {
    const hours = Math.min(Math.max(Number(body.hours) || 24, 1), 24 * 30);
    const until = new Date(Date.now() + hours * 3600_000).toISOString();
    await updateState(id, { pausedUntil: until, pauseReason: "Leo took over" });
    return text(`Bot paused for ${from} for ${hours} h.`);
  }
  if (action === "resume") {
    await updateState(id, { pausedUntil: undefined, pauseReason: undefined, optedOut: false });
    return text(`Bot answering ${from} again.`);
  }
  if (action) return text("unknown_action", 400);

  if (!message) return text("");

  // One automation per vowel on the iPhone: the same text arrives several
  // times within a second. Answer only the first copy.
  const fingerprint = createHash("sha256").update(`${id}\n${message}`).digest("hex").slice(0, 32);
  if (!(await claimOnce(fingerprint, 120))) return text("");

  if (!(await getBotSwitch()).on) return text("");

  if (OPT_OUT.test(message)) {
    await updateState(id, { optedOut: true });
    return text("");
  }
  const state = await getState(id);
  if (state.optedOut && OPT_IN.test(message)) {
    await updateState(id, { optedOut: false });
  } else if (isPaused(state)) {
    return text("");
  }

  try {
    const started = Date.now();
    const [reply, delay] = await Promise.all([replyToText(id, from, message), getReplyDelay()]);
    // Leo's "reply after" setting on /bot. The shortcut waits for this
    // response, so the whole request must stay under its ~60 s timeout.
    const wait = Math.min(delay * 1000, 50_000) - (Date.now() - started);
    if (reply && wait > 0) await new Promise((r) => setTimeout(r, wait));
    return text(reply);
  } catch (err) {
    // Never text the customer an error; Leo still has the message on his phone.
    console.error("[sms-shortcut] bot failed", err);
    return text("");
  }
}
