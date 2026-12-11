import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { JOBBER_AUTHORIZE_URL } from "@/lib/jobber";

/**
 * Starts the one-time Jobber connection (OAuth 2.0 + PKCE).
 * Open /api/jobber/connect?key=<JOBBER_CONNECT_KEY> while logged in to Jobber
 * as the account admin, then click "Allow Access".
 */
export async function GET(request: NextRequest) {
  const expected = process.env.JOBBER_CONNECT_KEY ?? "";
  const given = request.nextUrl.searchParams.get("key") ?? "";
  if (
    !expected ||
    !process.env.JOBBER_CLIENT_ID ||
    given.length !== expected.length ||
    !timingSafeEqual(Buffer.from(given), Buffer.from(expected))
  ) {
    return new Response("Not found", { status: 404 });
  }

  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = `${request.nextUrl.origin}/api/jobber/callback`;

  const url = new URL(JOBBER_AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: process.env.JOBBER_CLIENT_ID,
    redirect_uri: redirectUri,
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  const headers = new Headers({ Location: url.toString() });
  const cookie = (name: string, value: string) =>
    `${name}=${value}; Path=/api/jobber; Max-Age=600; HttpOnly; Secure; SameSite=Lax`;
  headers.append("Set-Cookie", cookie("jobber_oauth_state", state));
  headers.append("Set-Cookie", cookie("jobber_oauth_verifier", verifier));
  headers.set("Cache-Control", "no-store");
  return new Response(null, { status: 302, headers });
}
