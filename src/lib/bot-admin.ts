/**
 * Server-only: who may use the /bot page (Leo's ON/OFF switch).
 *
 * The password is the same SMS_SHORTCUT_SECRET the iPhone shortcut uses, so
 * there is nothing new to set in Vercel. After one login the browser keeps a
 * cookie for a year; the cookie holds a hash of the secret, never the secret,
 * and stops working as soon as the secret is changed.
 */
import { createHash, timingSafeEqual } from "node:crypto";

export const BOT_ADMIN_COOKIE = "gd_bot_admin";
export const BOT_ADMIN_MAX_AGE = 60 * 60 * 24 * 365;

const secret = () =>
  (process.env.SMS_SHORTCUT_SECRET ?? "").trim().replace(/^SMS_SHORTCUT_SECRET\s*=\s*/, "").trim();

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Accepts the secret as pasted, with or without "Bearer " and stray spaces. */
export function passwordMatches(input: string) {
  const s = secret();
  const given = input.trim().replace(/^Bearer\s+/i, "").trim();
  return s.length >= 16 && same(given, s);
}

export function adminToken() {
  return createHash("sha256").update(`go-details bot admin\n${secret()}`).digest("hex");
}

export function tokenValid(token: string | undefined) {
  return Boolean(token) && secret().length >= 16 && same(token!, adminToken());
}
