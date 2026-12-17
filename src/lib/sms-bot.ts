/**
 * Server-only: the SMS sales assistant ("brain") behind /api/sms-shortcut.
 *
 * Leo's iPhone runs a Shortcuts automation on every incoming text, posts the
 * sender and the message here and texts back whatever this returns (nothing
 * when the reply is empty). Memory lives in sms-store.ts, actions in tools.
 */
import OpenAI from "openai";
import { AUTO_PACKAGES, AUTO_VEHICLES, AUTO_EXTRAS, calculateAutoTotal } from "@/lib/auto-quiz-pricing";
import { AUTO_CALENDAR_PAUSED_UNTIL, autoCalendarPaused } from "@/lib/booking";
import { siteInfo } from "@/data/site-info";
import { createRequest, ensureProperty, findOrCreateClient, jobberConfigured } from "@/lib/jobber";
import { emailConfigured, sendBookingEmail } from "@/lib/notify-email";
import {
  appendTurns,
  getHistory,
  getState,
  updateState,
  type ConversationState,
  type Turn,
} from "@/lib/sms-store";

/** Override with OPENAI_MODEL (e.g. "gpt-6-luna" for the cheapest tier). */
const MODEL = process.env.OPENAI_MODEL || "gpt-6.2-sol";
/** How long the bot stays quiet after handing a conversation to Leo. */
const HANDOFF_PAUSE_HOURS = 72;

/** Same time blocks as the home / commercial quiz (PropertyCleaningQuiz). */
const HOME_TIME_BLOCKS: [string, number][] = [
  ["4 hrs", 244], ["4.5 hrs", 274], ["5 hrs", 305], ["5.5 hrs", 335.5], ["6 hrs", 366],
  ["6.5 hrs", 396.5], ["7 hrs", 427], ["7.5 hrs", 457.5], ["8 hrs", 488],
];

const money = (n: number) => `$${n.toFixed(2)}`;

function priceSheet() {
  const auto = AUTO_PACKAGES.map(
    (p) =>
      `- ${p.label} (${p.hint}): ` +
      AUTO_VEHICLES.map((v) => `${v} ${money(calculateAutoTotal(v, p.value, []))}`).join(", "),
  ).join("\n");
  const extras = AUTO_EXTRAS.map(
    (e) => `- ${e.label} ${money(e.price)} (with ${e.packages.join(", ")})`,
  ).join("\n");
  const home = HOME_TIME_BLOCKS.map(([h, p]) => `${h} ${money(p)}`).join(", ");
  return { auto, extras, home };
}

function systemPrompt() {
  const { auto, extras, home } = priceSheet();
  return `You are the text-message assistant for ${siteInfo.name}, a cleaning and mobile auto detailing company in Northern Colorado (${siteInfo.cities.join(", ")}). The owner is Leo (Leonardo). You answer texts sent to the business number ${siteInfo.phone}. Your messages are sent from Leo's own phone, so the customer sees them in the same thread as Leo's personal replies.

# Your goal
Turn people who text in into booked customers, with a friendly, confident, human tone. Answer the question, give the price right away when you can, and move to the next step. Gently steer cleaning customers toward a recurring plan (bi-weekly is the best value for most homes) without being pushy.

# How to write
- This is SMS: short, plain text, no markdown, no bullet lists, no links except ${siteInfo.url} when useful. Usually 1 to 3 sentences, at most about 450 characters.
- Reply in the customer's language (English by default).
- In your first reply of a conversation, say you are Go Details' virtual assistant and that Leo's team can jump in anytime.
- Ask one or two things at a time, not a form.
- Never invent prices, discounts, availability, policies or promises. If you don't know, say the team will confirm.
- You cannot see a calendar and cannot confirm a date or time. Collect the customer's preferred days/times; the team confirms the appointment.

# Services and prices (taxes not included; final price is confirmed by the team)
Mobile auto detailing, done in the customer's driveway. Price by package and vehicle type:
${auto}
Add-ons:
${extras}
${autoCalendarPaused() ? `Winter notice: until ${AUTO_CALENDAR_PAUSED_UNTIL} auto detailing is scheduled case by case because of Colorado winter weather. Take the request and say the team will reach out to pick a day and time that suits the weather.\n` : ""}
Home cleaning (deep clean, recurring, move-in/move-out, Airbnb turnovers): priced by time block, minimum 4 hours. ${home}. Rough guide: up to 1,000 sq ft / 1 bedroom usually 4 hrs; bigger homes need more time. Frequencies: weekly, bi-weekly, monthly or one-time. Homes over 2,500 sq ft, and anything unusual, get a custom quote after a walkthrough.
Commercial cleaning (offices, retail, medical, other): custom quote after a walkthrough.
Home + Auto bundle (home cleaned and car detailed the same day): auto detailing price as above, cleaning quoted by the team.
More info and online booking: ${siteInfo.url}

# What to collect before creating the request
Service and the details that set the price (auto: vehicle type or year/make/model, package, add-ons; cleaning: type of clean, home size, frequency), the customer's name, the service address, and preferred days/times. E-mail is optional. Do not ask for anything you already have.

# Tools
- create_jobber_request: as soon as the customer clearly wants to book or get a quote and you have the service, their name and the address, create the request so Leo sees it in Jobber. Create it only once per conversation; afterwards just keep helping. Then tell the customer the team will confirm the time (and the final quote, if it isn't a fixed price).
- hand_off_to_leo: when the customer is upset or complains, mentions damage or a refund, asks for something outside the services above, is a large commercial lead, asks for a person, or you are unsure. After calling it, tell the customer Leo will text them personally soon. The bot then stays quiet in this thread.
- no_reply: when the text is not from a potential or current customer (family, friends, employees, personal matters, delivery codes, spam, automated messages), or when nothing needs a reply (for example "ok", "thanks!", an emoji, or a reaction) after the conversation is already wrapped up. Calling it means nothing is sent.

Each customer message comes with a header in square brackets with the time it arrived and who sent it. If the sender shows as a name instead of a number, that person is saved in Leo's contacts: they may be a past customer or someone personal, so read the message carefully before acting. When such a sender wants to book, ask for the best phone number for the booking before creating the request.`;
}

const TOOLS: OpenAI.Responses.FunctionTool[] = [
  {
    name: "create_jobber_request",
    description:
      "Create the customer and a new Request in Jobber (Leo's job management app) with everything collected so far, and e-mail Leo a copy. Use once per conversation, when the customer wants to book or get a quote.",
    type: "function",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["name", "service", "summary", "phone", "email", "street", "city", "state", "zip", "estimated_total"],
      properties: {
        name: { type: "string", description: "Customer's full name." },
        service: { type: "string", enum: ["auto", "home", "commercial", "bundle", "other"] },
        summary: {
          type: "string",
          description:
            "Everything Leo needs for the quote, one item per line: vehicle or home details, package/frequency/time block, add-ons, preferred days/times, special notes.",
        },
        phone: {
          type: "string",
          description: "Customer's phone number. Use the sender's number unless they gave another one; empty string if unknown.",
        },
        email: { type: "string", description: "Customer's e-mail, or empty string." },
        street: { type: "string", description: "Service address street, or empty string." },
        city: { type: "string", description: "City, or empty string." },
        state: { type: "string", description: "State (default CO), or empty string." },
        zip: { type: "string", description: "ZIP code, or empty string." },
        estimated_total: {
          type: ["number", "null"],
          description: "Estimated price quoted to the customer from the price list, or null.",
        },
      },
    },
  },
  {
    name: "hand_off_to_leo",
    description:
      "Pause the assistant in this conversation and alert Leo so he replies personally. Use for complaints, damage, refunds, large commercial leads, requests for a person, or anything you are unsure about.",
    type: "function",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["reason", "summary"],
      properties: {
        reason: { type: "string", description: "Short reason, e.g. 'complaint about last visit'." },
        summary: { type: "string", description: "What the customer wants, in two or three sentences, for Leo." },
      },
    },
  },
  {
    name: "no_reply",
    description:
      "Send nothing back. Use for personal or non-customer messages, spam, automated texts, or a closing 'ok'/'thanks' that needs no answer.",
    type: "function",
    strict: true,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["reason"],
      properties: { reason: { type: "string" } },
    },
  },
];

type Ctx = { id: string; from: string; state: ConversationState; silent: boolean; handedOff: boolean };

type JobberInput = {
  name: string;
  service: string;
  summary: string;
  phone: string;
  email: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  estimated_total: number | null;
};

const SERVICE_TITLES: Record<string, string> = {
  auto: "Auto Detailing",
  home: "Home Cleaning",
  commercial: "Commercial Cleaning",
  bundle: "Home + Auto Bundle",
  other: "Other service",
};

async function createJobberRequest(ctx: Ctx, input: JobberInput): Promise<string> {
  if (ctx.state.jobberRequestId) {
    return "A request was already created for this conversation; do not create another. Keep helping the customer.";
  }
  const phone = input.phone || (/\d{7,}/.test(ctx.from.replace(/\D/g, "")) ? ctx.from : "");
  const hasAddress = Boolean(input.street && input.city && input.zip);
  const address = hasAddress
    ? { street: input.street, city: input.city, state: input.state || "CO", zip: input.zip }
    : undefined;
  const title = `${SERVICE_TITLES[input.service] ?? "Service"} (text message)`;
  const rows = [
    { label: "Service", value: SERVICE_TITLES[input.service] ?? input.service },
    { label: "Name", value: input.name },
    { label: "Phone", value: phone || "(unknown)" },
    ...(input.email ? [{ label: "Email", value: input.email }] : []),
    { label: "Address", value: address ? `${address.street}, ${address.city}, ${address.state} ${address.zip}` : "(not given yet)" },
    ...(input.estimated_total != null ? [{ label: "Estimate quoted", value: money(input.estimated_total) }] : []),
    { label: "Details", value: input.summary },
    { label: "Source", value: "SMS assistant" },
  ];
  const notes = rows.map((r) => `${r.label}: ${r.value}`).join("\n");

  let url: string | undefined;
  let inJobber = false;
  if (jobberConfigured() && phone) {
    try {
      const client = await findOrCreateClient({ name: input.name, email: input.email, phone, address });
      let propertyId: string | undefined;
      if (address) {
        try {
          propertyId = await ensureProperty(client.id, address);
        } catch (err) {
          console.error("[sms-bot] Jobber property failed", err);
        }
      }
      const created = await createRequest({ clientId: client.id, propertyId, title, details: notes });
      url = created.url;
      inJobber = true;
      ctx.state = await updateState(ctx.id, { jobberRequestId: created.id, jobberRequestUrl: url });
    } catch (err) {
      console.error("[sms-bot] Jobber failed", err);
    }
  }

  let emailed = false;
  if (emailConfigured()) {
    try {
      await sendBookingEmail({
        subject: `New request by text: ${SERVICE_TITLES[input.service] ?? "Service"} — ${input.name}`,
        replyTo: input.email || undefined,
        rows,
        footer: inJobber
          ? `Already in Jobber as a new Request${url ? `: ${url}` : "."}`
          : "⚠️ NOT in Jobber (connection failed or no phone number). Please add it manually.",
      });
      emailed = true;
    } catch (err) {
      console.error("[sms-bot] e-mail failed", err);
    }
  }

  if (!inJobber && !emailed) {
    console.error("[sms-bot] REQUEST NOT DELIVERED", JSON.stringify({ title, notes }));
    return "The request could not be saved right now. Tell the customer the team will follow up shortly; do not mention a system error.";
  }
  if (!inJobber) {
    // Avoid creating it twice once e-mail alone carried it.
    ctx.state = await updateState(ctx.id, { jobberRequestId: "emailed-only" });
  }
  return "Request created and Leo was notified. Tell the customer the team will confirm the day and time.";
}

async function handOff(ctx: Ctx, input: { reason: string; summary: string }): Promise<string> {
  const until = new Date(Date.now() + HANDOFF_PAUSE_HOURS * 3600_000).toISOString();
  ctx.state = await updateState(ctx.id, { pausedUntil: until, pauseReason: input.reason });
  ctx.handedOff = true;
  if (emailConfigured()) {
    try {
      const history = await getHistory(ctx.id);
      await sendBookingEmail({
        subject: `Text needs you: ${input.reason} — ${ctx.from}`,
        rows: [
          { label: "From", value: ctx.from },
          { label: "Reason", value: input.reason },
          { label: "Summary", value: input.summary },
          {
            label: "Last messages",
            value: history.slice(-6).map((t) => `${t.role === "user" ? "Customer" : "Bot"}: ${t.text}`).join("\n") || "—",
          },
        ],
        footer: `The assistant is paused in this conversation for ${HANDOFF_PAUSE_HOURS} hours. Reply to the customer from your phone.`,
      });
    } catch (err) {
      console.error("[sms-bot] hand-off e-mail failed", err);
    }
  }
  return "Leo was alerted and the assistant is paused here. Tell the customer, briefly, that Leo will text them personally soon.";
}

async function runTool(ctx: Ctx, call: OpenAI.Responses.ResponseFunctionToolCall): Promise<string> {
  const input = JSON.parse(call.arguments || "{}") as Record<string, unknown>;
  switch (call.name) {
    case "create_jobber_request":
      return createJobberRequest(ctx, input as unknown as JobberInput);
    case "hand_off_to_leo":
      return handOff(ctx, input as { reason: string; summary: string });
    case "no_reply":
      ctx.silent = true;
      return "Nothing will be sent. End your turn without any text.";
    default:
      return `Unknown tool ${call.name}`;
  }
}

let openai: OpenAI | null = null;
const getClient = () => (openai ??= new OpenAI());

function toInput(history: Turn[]): OpenAI.Responses.ResponseInputItem[] {
  const start = history.findIndex((t) => t.role === "user");
  return history
    .slice(start < 0 ? history.length : start)
    .map((t) => ({ role: t.role, content: t.text }));
}

/**
 * Handles one incoming text. Returns the reply to send, or "" for no reply.
 * `id` identifies the conversation (normalized sender), `from` is how the
 * sender appeared on the phone (number or contact name).
 */
export async function replyToText(id: string, from: string, text: string): Promise<string> {
  const ctx: Ctx = { id, from, state: await getState(id), silent: false, handedOff: false };
  const history = await getHistory(id);
  const receivedAt = new Date().toLocaleString("en-US", { timeZone: "America/Denver", dateStyle: "full", timeStyle: "short" });
  const userTurn = `[${receivedAt} Mountain Time · from ${from}]\n${text}`;

  let input: OpenAI.Responses.ResponseInputItem[] = [...toInput(history), { role: "user", content: userTurn }];
  let previousId: string | undefined;
  let reply = "";

  for (let i = 0; i < 5; i++) {
    const response = await getClient().responses.create({
      model: MODEL,
      instructions: systemPrompt(),
      input,
      tools: TOOLS,
      max_output_tokens: 4000,
      ...(previousId ? { previous_response_id: previousId } : {}),
    });
    previousId = response.id;
    reply = response.output_text.trim();

    const calls = response.output.filter(
      (o): o is OpenAI.Responses.ResponseFunctionToolCall => o.type === "function_call",
    );
    if (calls.length === 0) break;

    const outputs: OpenAI.Responses.ResponseInputItem[] = [];
    for (const call of calls) {
      let output: string;
      try {
        output = await runTool(ctx, call);
      } catch (err) {
        console.error(`[sms-bot] tool ${call.name} failed`, err);
        output = "This action failed. Continue without it and do not mention a system error.";
      }
      outputs.push({ type: "function_call_output", call_id: call.call_id, output });
    }
    if (ctx.silent) break;
    // Next round continues the same response chain with just the tool results.
    input = outputs;
  }

  if (ctx.silent) reply = "";
  const now = new Date().toISOString();
  await appendTurns(id, [
    { role: "user", text: userTurn, at: now },
    ...(reply ? [{ role: "assistant" as const, text: reply, at: now }] : []),
  ]);
  return reply;
}
