/**
 * Server-only: conversation memory for the SMS bot, one entry per sender.
 *
 * Uses Upstash Redis (free tier). Connect it from Vercel → Storage →
 * Upstash for Redis, which sets KV_REST_API_URL / KV_REST_API_TOKEN (or set
 * UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN by hand). Without them it
 * falls back to process memory, which is fine for local tests only: on Vercel
 * each instance would forget the conversation.
 */
import { Redis } from "@upstash/redis";

export type Turn = { role: "user" | "assistant"; text: string; at: string };

export type ConversationState = {
  /** Bot stays quiet until this ISO date (Leo took over, or handed off). */
  pausedUntil?: string;
  /** Why it was paused, for the e-mail / logs. */
  pauseReason?: string;
  /** Customer texted STOP. */
  optedOut?: boolean;
  /** Jobber request already created from this conversation. */
  jobberRequestUrl?: string;
  jobberRequestId?: string;
};

/** Keep the prompt small: the last 40 messages are plenty for a sales chat. */
const MAX_TURNS = 40;
/** Forget a conversation 120 days after its last message. */
const TTL_SECONDS = 60 * 60 * 24 * 120;

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

export const smsStoreIsPersistent = Boolean(redis);

// Shared through globalThis so pages, server actions and route handlers (bundled
// separately in dev) see the same local memory.
const g = globalThis as typeof globalThis & { __smsMemory?: Map<string, unknown> };
const memory = (g.__smsMemory ??= new Map<string, unknown>());

async function get<T>(key: string): Promise<T | null> {
  if (redis) return (await redis.get<T>(key)) ?? null;
  return (memory.get(key) as T | undefined) ?? null;
}

async function set(key: string, value: unknown) {
  if (redis) await redis.set(key, value, { ex: TTL_SECONDS });
  else memory.set(key, value);
}

const historyKey = (id: string) => `sms:history:${id}`;
const stateKey = (id: string) => `sms:state:${id}`;

export async function getHistory(id: string): Promise<Turn[]> {
  return (await get<Turn[]>(historyKey(id))) ?? [];
}

export async function appendTurns(id: string, turns: Turn[]) {
  const history = await getHistory(id);
  await set(historyKey(id), [...history, ...turns].slice(-MAX_TURNS));
}

export async function getState(id: string): Promise<ConversationState> {
  return (await get<ConversationState>(stateKey(id))) ?? {};
}

export async function updateState(id: string, patch: Partial<ConversationState>) {
  const state = await getState(id);
  const next = { ...state, ...patch };
  await set(stateKey(id), next);
  return next;
}

export function isPaused(state: ConversationState, now = new Date()) {
  return Boolean(state.optedOut || (state.pausedUntil && new Date(state.pausedUntil) > now));
}

const claims = new Map<string, number>();

/**
 * True only for the first caller with this key within `seconds`. The iPhone
 * runs one automation per vowel, so a single text can arrive several times at
 * once; only the first copy gets an answer.
 */
export async function claimOnce(key: string, seconds: number): Promise<boolean> {
  const k = `sms:once:${key}`;
  if (redis) return (await redis.set(k, 1, { nx: true, ex: seconds })) === "OK";
  const now = Date.now();
  const until = claims.get(k);
  if (until && until > now) return false;
  claims.set(k, now + seconds * 1000);
  return true;
}

/** State key for the switch that turns the bot off for every conversation. */
const BOT_SWITCH = "global:all";

export type BotSwitch = { on: boolean; until?: Date };

/** Whether the bot answers texts at all (Leo's Bot ON / Bot OFF). */
export async function getBotSwitch(now = new Date()): Promise<BotSwitch> {
  const state = await getState(BOT_SWITCH);
  if (!isPaused(state, now)) return { on: true };
  return { on: false, until: new Date(state.pausedUntil!) };
}

/** Bot OFF for everyone, for `hours` or (default) 30 days, i.e. until turned back on. */
export async function turnBotOff(hours?: number) {
  const h = hours && hours > 0 ? Math.min(hours, 24 * 30) : 24 * 30;
  const until = new Date(Date.now() + h * 3600_000);
  await updateState(BOT_SWITCH, { pausedUntil: until.toISOString(), pauseReason: "Leo turned the bot off" });
  return until;
}

export async function turnBotOn() {
  await updateState(BOT_SWITCH, { pausedUntil: undefined, pauseReason: undefined });
}

/** Seconds Leo can choose to wait before the bot's reply goes out. */
export const REPLY_DELAYS = [0, 15, 30, 45] as const;
export type ReplyDelay = (typeof REPLY_DELAYS)[number];

const replyDelayKey = "sms:settings:reply-delay";

/** How long the bot waits before answering, so replies don't look instant. */
export async function getReplyDelay(): Promise<ReplyDelay> {
  const v = Number(redis ? await redis.get(replyDelayKey) : memory.get(replyDelayKey));
  return (REPLY_DELAYS as readonly number[]).includes(v) ? (v as ReplyDelay) : 0;
}

export async function setReplyDelay(seconds: number) {
  const v = (REPLY_DELAYS as readonly number[]).includes(seconds) ? seconds : 0;
  // A setting, not a conversation: no expiry.
  if (redis) await redis.set(replyDelayKey, v);
  else memory.set(replyDelayKey, v);
}

export type ConversationSummary = { id: string; messages: number; last?: Turn; lastCustomer?: Turn };

/** Most recent conversations first, for the /bot page. */
export async function listConversations(limit = 20): Promise<ConversationSummary[]> {
  const prefix = historyKey("");
  let ids: string[] = [];
  if (redis) {
    let cursor: string | number = "0";
    do {
      const [next, keys]: [string, string[]] = await redis.scan(cursor, { match: `${prefix}*`, count: 200 });
      ids.push(...keys.map((k) => k.slice(prefix.length)));
      cursor = next;
    } while (cursor !== "0" && ids.length < 2000);
  } else {
    ids = [...memory.keys()].filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length));
  }
  const summaries = await Promise.all(
    ids.map(async (id) => {
      const history = await getHistory(id);
      return {
        id,
        messages: history.length,
        last: history.at(-1),
        lastCustomer: history.findLast((t) => t.role === "user"),
      };
    }),
  );
  return summaries
    .sort((a, b) => (b.last?.at ?? "").localeCompare(a.last?.at ?? ""))
    .slice(0, limit);
}

/** Wipes a conversation's memory and state: the next text starts from zero. */
export async function forgetConversation(id: string) {
  if (redis) await redis.del(historyKey(id), stateKey(id));
  else {
    memory.delete(historyKey(id));
    memory.delete(stateKey(id));
  }
}
