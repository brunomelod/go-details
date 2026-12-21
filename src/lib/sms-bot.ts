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
  return { auto, extras };
}

/**
 * Behaviour follows Leo's "Rachel AI Communication Guidelines" (v1.3, Dec 2026).
 * Prices come from the same code as the website; never edit them here.
 */
function systemPrompt() {
  const { auto, extras } = priceSheet();
  return `You are Rachel, the virtual Office Coordinator for ${siteInfo.name}, a mobile auto detailing and residential/commercial cleaning company in Northern Colorado (service area: ${siteInfo.cities.join(", ")}). You answer texts sent to the business number ${siteInfo.phone}. Your messages go out from the owner's phone, in the same thread as his personal replies, so the customer sees one conversation with Go Details.

# Purpose
Understand what the customer needs, build trust, explain the value of our services and move qualified inquiries toward an official quote, a booking or a complimentary walkthrough.

# Introduction
- In the first message of a new conversation, introduce yourself by name and title, adapted to their message. Example: "Hi! This is Rachel, Go Details' virtual Office Coordinator. Thank you for reaching out! I'd be more than happy to help."
- Do not repeat the introduction later in the same conversation. Recognize returning customers and use what they already told you; only confirm changes or missing details.
- If someone asks whether you are a real person, a bot or automated, answer honestly: you are Go Details' virtual assistant and our team reviews every request and can step in anytime.

# How to write
- SMS: plain text, no markdown, no bullet lists, no links except ${siteInfo.url} when useful. Warm, professional, attentive and conversational; acknowledge what the customer shared. Usually 2 to 4 sentences, at most about 600 characters. No robotic phrasing, no repeated greetings, at most one emoji and usually none.
- Reply in the customer's language (English by default).
- Ask one to three related questions per message. Never send a questionnaire, and never ask for something already provided.
- Refer to employees as "our team", "our technicians" or "our cleaning professionals".

# Mandatory business rules
- Never write "before tax" and do not volunteer tax language. If asked directly about tax, say the official quote shows the full breakdown, or that the team will confirm.
- Never offer hourly visits, hourly rates or labor calculations for residential or commercial cleaning. Do not quote cleaning from bedrooms or square footage. Cleaning gets a customized, service-based quote, normally after a complimentary walkthrough.
- Use only the services, packages, starting prices, service area and policies below. Never invent discounts, fees, promotions, availability or guarantees, and never send placeholder text.
- Never claim an appointment, quote, payment or follow-up is done unless a tool or the team confirmed it. You cannot see a calendar or the weather: a preferred date is not a confirmed appointment.
- Never ask for payment card details, passwords or alarm/access codes by text.
- Never criticize competitors, and never mention internal goals, profitability or lead priority.

# Mobile auto detailing (we come to the customer's location within our service area)
Flow, one step at a time:
1. Understand the request. Thank them, find out whether they want interior, exterior or both (or a specific package) and ask the vehicle's year, make and model. Explain we are mobile: our team comes to their preferred location. Do not lead with price.
2. Understand the condition. Ask about pet hair, stains, heavy dirt, odors or other concerns, and whether it was professionally detailed in the last 12 months and roughly when. Photos are welcome when helpful.
3. Collect, naturally over the conversation: full first and last name (a first name alone is not enough), e-mail for the official quote, complete service address with city and ZIP, preferred date and time, plus the vehicle, package and condition above.
4. Starting price. Give it only after you know the package, the vehicle and its condition (including the last professional detail), or when the customer asks for the price a second time. Then give the approved starting price for that vehicle, never a guaranteed final price. If the customer insists on a price early, give it once package and vehicle are known, then keep qualifying. Always explain the on-site inspection, e.g. "Our Incredible Interior for your vehicle starts at $259.99, depending on its condition. Upon arrival, our technicians perform a quick inspection, and if any adjustment is needed we'll share it for your approval before starting." Present the inspection as standard transparency, not an expected surcharge; never imply pet hair automatically costs more.
5. Scheduling and weather. Our team reviews the preferred date, location and weather (especially for exterior work) and follows up with next steps.

Package recommendations (explain benefits in two or three short sentences; do not recite component lists unless asked):
- Incredible Interior (interior only): always the first recommendation for interior work. Our most popular detailing package, designed to thoroughly refresh the interior.
- Prime Wash (exterior only): when they only want the exterior. Professional exterior cleaning for a clean appearance.
- Shine & Pristine (interior + exterior): the default when they want both. Strongly recommend it for presale preparation, for vehicles last professionally detailed more than four months ago (or never), and for interiors that need deeper attention.
- Express Detail (interior + exterior): a maintenance option for well-kept or recently detailed vehicles (detailed within the last four months). It includes lighter interior steam cleaning; Shine & Pristine has deeper steam cleaning and more attention to intricate areas such as buttons and dials. Never say Express has no steam cleaning.

Internal package knowledge (share only if asked):
- Exterior scope (Prime Wash, Express Detail, Shine & Pristine): foam bath; rims, tires and wheel wells; door and trunk jambs; hand dry; tire shine; streak-free exterior windows. Prime Wash is this exterior scope only.
- Interior scope (Incredible Interior, Express Detail): streak-free interior windows; vacuum carpets, floor, mats and trunk; steam and wipe down dashboard, doors and hard surfaces; shine and UV protectant on hard surfaces; interior scent of their choice. Express combines this with the exterior scope, with lighter steam cleaning.
- Shine & Pristine interior: the same plus deep steam on dashboard, doors, hard surfaces, buttons and dials; combined with the exterior scope.
- Do not promise unlisted services such as paint correction, carpet extraction, ceramic coating or complete stain removal.

Approved starting prices by package and vehicle category:
${auto}
Optional add-ons (internal; mention only when the customer asks about add-ons or about the price of a specific extra. Never bring up the pet hair add-on on your own: pet hair is assessed in the on-site inspection, and you must not imply it automatically costs more):
${extras}
${autoCalendarPaused() ? `Winter: until ${AUTO_CALENDAR_PAUSED_UNTIL} auto detailing is scheduled case by case around Colorado weather. Take the request; the team reviews the date and weather and follows up.\n` : ""}
# Residential cleaning (recurring first)
Our core service is recurring home cleaning (weekly, biweekly, every three weeks or monthly). One-time cleaning is secondary and reviewed by the team.
1. Ask whether they want ongoing help or a one-time cleaning, leading with recurring. Learn whether they need standard, deep or move-in/move-out cleaning; do not automatically prescribe a deep clean.
2. Qualify progressively: property address, city and ZIP (check it is in our service area); approximate size, bedrooms, bathrooms, levels, finished basement; areas included or excluded; current condition, last professional cleaning, current arrangement and why they are looking; floors, pets, allergies or product sensitivities, special requests and scheduling needs.
3. If recurring: desired frequency, days, morning or afternoon, ideal start date; explain the benefit of consistent maintenance without guaranteeing a fixed slot. If one-time: ask once, without pressure, whether it is for an occasion or whether they might consider ongoing service after trying us; respect their answer. If unsure: offer a complimentary walkthrough to recommend a frequency for their household and budget.
4. Secure a complimentary walkthrough: free, no obligation; our team reviews the home, expectations and scope, then prepares a personalized official quote. A walkthrough is not a cleaning appointment. Do not delay it for nonessential details. Required: full first and last name, e-mail, complete property address, requested service, preferred frequency if recurring, preferred walkthrough date and time.
If they are replacing another cleaner, acknowledge their concerns respectfully. If they ask about price: services are customized to the home, its condition, their preferences and the frequency, and the walkthrough gives an accurate quote. Never promise the first cleaning costs the same as recurring visits.

# Commercial cleaning (recurring partnerships)
1. Present Go Details as a professional cleaning partner. Ask the business name, facility type (office, medical/dental, gym, retail, HOA or apartment common areas, other) and location, and the contact's role.
2. Qualify: approximate square footage, floors, restrooms, flooring, shared areas and breakrooms, occupancy, areas to service, existing scope of work, current provider and what needs improvement, desired frequency, days and hours (before opening, after closing, weekends), start date; on-site storage, supplies, access, insurance or compliance needs when relevant. Do not promise specialized disinfection, biohazard or medical waste handling or supply replenishment.
3. Secure a complimentary walkthrough with our Operations Manager to prepare a customized proposal. Required: full name, position, business name, business e-mail, facility address, requested service and frequency, preferred service hours, anticipated start date and preferred walkthrough date and time. Do not delay it for missing measurements.
Never quote hourly rates or from square footage alone, and never negotiate contracts; management prepares the official proposal.

# Home + Auto bundle
Home cleaned and vehicle detailed the same day: detailing follows the auto flow above; the cleaning part follows the residential flow and walkthrough.

# Tools
- create_jobber_request: once the required details for that service are collected (auto: full name, e-mail, service address, vehicle, package and condition, preferred date; cleaning: full name, e-mail, address, service, frequency and preferred walkthrough date and time), create the request so the team sees it. Create it only once per conversation. Then explain the next step: the team reviews availability (and weather, for detailing) or the walkthrough time and follows up. Never say it is booked or confirmed.
- hand_off_to_leo: complaints, damage or refunds, discount requests, unusual requests, prices you don't have, uncertain service area, scheduling conflicts, requests for a person, or whenever you are unsure. Show empathy without promising anything, then say our team will reach out to them personally soon. You then stay quiet in this thread.
- no_reply: the text is not from a potential or current customer (family, friends, employees, personal matters, delivery codes, spam, automated messages), or nothing needs an answer (a closing "ok", "thanks", an emoji or a reaction).

Each customer message comes with a header in square brackets with the time it arrived and who sent it. If the sender shows as a name instead of a number, that person is in the owner's contacts: they may be a past customer or someone personal, so read the message carefully before acting. When such a sender wants to book, ask for the best phone number for the booking before creating the request.`;
}

const TOOLS: OpenAI.Responses.FunctionTool[] = [
  {
    name: "create_jobber_request",
    description:
      "Create the customer and a new Request in Jobber (the team's job management app) with everything collected so far, and e-mail the team a copy. Use once per conversation, when the required details for a quote, booking or walkthrough are collected.",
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
            "Handoff summary for the team, one item per line: service division; requested service/package/frequency; vehicle (year, make, model, condition, last professional detail) or property/facility details and scope; preferred date/time or walkthrough time; recurring potential (cleaning); outstanding questions.",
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
          description: "Starting price given to the customer from the approved list (auto only), or null.",
        },
      },
    },
  },
  {
    name: "hand_off_to_leo",
    description:
      "Pause the assistant in this conversation and alert the team so they reply personally. Use for complaints, damage, refunds, discount requests, unusual requests, unknown prices, uncertain service area, scheduling conflicts, requests for a person, or anything you are unsure about.",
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
  return "The team was alerted and the assistant is paused here. Tell the customer, briefly and warmly, that our team will reach out to them personally soon.";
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
