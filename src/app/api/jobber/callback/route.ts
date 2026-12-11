import type { NextRequest } from "next/server";
import { exchangeToken, jobberGql } from "@/lib/jobber";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function noStoreHeaders() {
  const h = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
  // Single-use: clear the state and PKCE verifier cookies.
  for (const name of ["jobber_oauth_state", "jobber_oauth_verifier"]) {
    h.append("Set-Cookie", `${name}=; Path=/api/jobber; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  }
  return h;
}

function page(title: string, body: string, status = 200) {
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:640px;margin:48px auto;padding:0 20px;color:#111}
code,textarea{font:14px ui-monospace,monospace}textarea{width:100%;height:80px;padding:8px}
.box{background:#f4f4f2;border-radius:12px;padding:16px 20px;margin:16px 0}</style></head>
<body><h1>${esc(title)}</h1>${body}</body></html>`,
    { status, headers: noStoreHeaders() },
  );
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const state = params.get("state");
  const savedState = request.cookies.get("jobber_oauth_state")?.value;
  const verifier = request.cookies.get("jobber_oauth_verifier")?.value;

  if (!state || !savedState || state !== savedState || !verifier) {
    return page(
      "Connection expired",
      "<p>This link is missing or expired. Start again from <code>/api/jobber/connect</code>.</p>",
      400,
    );
  }
  if (params.get("error")) {
    return page("Not connected", `<p>Jobber said: ${esc(params.get("error") ?? "")}</p>`, 400);
  }
  const code = params.get("code");
  if (!code) return page("Not connected", "<p>No authorization code received.</p>", 400);

  try {
    const tokens = await exchangeToken({
      grant_type: "authorization_code",
      code,
      redirect_uri: `${request.nextUrl.origin}/api/jobber/callback`,
      code_verifier: verifier,
    });
    const { account } = await jobberGql<{ account: { id: string; name: string } }>(
      "query { account { id name } }",
      {},
      tokens.access_token,
    );

    return page(
      "Jobber connected",
      `<p>Connected to <strong>${esc(account.name)}</strong>.</p>
<div class="box"><p><strong>Last step:</strong> copy the value below into Vercel →
Project → Settings → Environment Variables as <code>JOBBER_REFRESH_TOKEN</code>
(Production), then redeploy.</p>
<textarea readonly onclick="this.select()">${esc(tokens.refresh_token ?? "")}</textarea>
<p>Treat it like a password. Do not share it or paste it anywhere else.</p></div>`,
    );
  } catch (err) {
    console.error("[jobber] callback failed", err);
    return page("Not connected", "<p>Could not finish the connection. Check the server logs.</p>", 500);
  }
}
