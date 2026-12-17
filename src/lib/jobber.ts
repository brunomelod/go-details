/**
 * Server-only helpers for Jobber's GraphQL API.
 *
 * Auth model (custom integration, one Jobber account):
 * - The app "Go Details Website" lives in Jobber's Developer Center (Draft).
 * - An admin connects it once via /api/jobber/connect → Jobber → /api/jobber/callback.
 * - The callback shows the refresh token, which goes into the Vercel env var
 *   JOBBER_REFRESH_TOKEN. Refresh token rotation is OFF on the app, so that
 *   token stays valid until the app is disconnected or the secret is regenerated.
 * - Each server instance trades it for a 60-minute access token and caches it.
 *
 * Docs: developer.getjobber.com/docs/building_your_app/app_authorization
 */

export const JOBBER_API_URL = "https://api.getjobber.com/api/graphql";
export const JOBBER_AUTHORIZE_URL = "https://api.getjobber.com/api/oauth/authorize";
export const JOBBER_TOKEN_URL = "https://api.getjobber.com/api/oauth/token";
/** Latest active version in Jobber's changelog (checked 11 Dec 2026). */
export const JOBBER_API_VERSION = process.env.JOBBER_API_VERSION || "2026-11-26";

export function jobberConfigured() {
  return Boolean(
    process.env.JOBBER_CLIENT_ID &&
      process.env.JOBBER_CLIENT_SECRET &&
      process.env.JOBBER_REFRESH_TOKEN,
  );
}

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
};

export async function exchangeToken(params: Record<string, string>): Promise<TokenResponse> {
  const body = new URLSearchParams({
    client_id: process.env.JOBBER_CLIENT_ID ?? "",
    client_secret: process.env.JOBBER_CLIENT_SECRET ?? "",
    ...params,
  });
  const res = await fetch(JOBBER_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Jobber token endpoint ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
  return (await res.json()) as TokenResponse;
}

let cached: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const refresh = process.env.JOBBER_REFRESH_TOKEN;
  if (!refresh) throw new Error("JOBBER_REFRESH_TOKEN is not set");
  const t = await exchangeToken({ grant_type: "refresh_token", refresh_token: refresh });
  cached = { token: t.access_token, expiresAt: Date.now() + (t.expires_in ?? 3600) * 1000 };
  return t.access_token;
}

type GqlError = { message: string };

export async function jobberGql<T>(
  query: string,
  variables: Record<string, unknown> = {},
  accessToken?: string,
): Promise<T> {
  const run = async (token: string) =>
    fetch(JOBBER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-JOBBER-GRAPHQL-VERSION": JOBBER_API_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    });

  let res = await run(accessToken ?? (await getAccessToken()));
  if (res.status === 401 && !accessToken) {
    cached = null;
    res = await run(await getAccessToken());
  }
  if (!res.ok) {
    throw new Error(`Jobber API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const json = (await res.json()) as { data?: T; errors?: GqlError[] };
  if (json.errors?.length) {
    throw new Error(`Jobber GraphQL: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data as T;
}

type UserError = { message: string; path?: string[] };

function assertNoUserErrors(where: string, errors?: UserError[]) {
  if (errors?.length) {
    throw new Error(`${where}: ${errors.map((e) => e.message).join("; ")}`);
  }
}

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  // Jobber can reject an empty last name ("Last name is required").
  if (parts.length === 1) return { firstName: parts[0], lastName: "-" };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
}

export type Address = { street: string; city: string; state: string; zip: string };

const toJobberAddress = (a: Address) => ({
  street1: a.street.trim(),
  city: a.city.trim(),
  province: a.state.trim(),
  postalCode: a.zip.trim(),
  country: "United States",
});

const digits = (v: string) => v.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");

/**
 * Finds a client by exact e-mail match (or, with no e-mail, by phone number),
 * or creates one. Returns the client id. E-mail and address are optional for
 * leads that come in by text message.
 */
export async function findOrCreateClient(input: {
  name: string;
  email?: string;
  phone: string;
  address?: Address;
}): Promise<{ id: string; created: boolean }> {
  const email = (input.email ?? "").trim().toLowerCase();
  const phone = digits(input.phone);

  try {
    const found = await jobberGql<{
      clients: {
        nodes: { id: string; emails: { address: string }[]; phones: { number: string }[] }[];
      };
    }>(
      `query FindClient($q: String!) {
        clients(searchTerm: $q, first: 10) { nodes { id emails { address } phones { number } } }
      }`,
      { q: email || phone },
    );
    const match = found.clients.nodes.find((c) =>
      email
        ? c.emails.some((e) => e.address.trim().toLowerCase() === email)
        : phone.length >= 10 && c.phones.some((p) => digits(p.number) === phone),
    );
    if (match) return { id: match.id, created: false };
  } catch (err) {
    // Search is a nice-to-have: a duplicate client is better than a lost lead.
    console.warn("[jobber] client search failed, creating a new client", err);
  }

  const { firstName, lastName } = splitName(input.name);
  const created = await jobberGql<{
    clientCreate: { client: { id: string } | null; userErrors: UserError[] };
  }>(
    `mutation CreateClient($input: ClientCreateInput!) {
      clientCreate(input: $input) { client { id } userErrors { message path } }
    }`,
    {
      input: {
        firstName,
        lastName,
        ...(email ? { emails: [{ description: "MAIN", primary: true, address: email }] } : {}),
        phones: [{ description: "MAIN", primary: true, number: input.phone.trim() }],
        ...(input.address ? { billingAddress: toJobberAddress(input.address) } : {}),
      },
    },
  );
  assertNoUserErrors("clientCreate", created.clientCreate.userErrors);
  if (!created.clientCreate.client) throw new Error("clientCreate returned no client");
  return { id: created.clientCreate.client.id, created: true };
}

const norm = (v?: string | null) => (v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Returns the id of the client's property at this address, creating it if the
 * client doesn't have one yet (repeat customers keep a single property).
 */
export async function ensureProperty(clientId: string, address: Address): Promise<string> {
  const existing = await jobberGql<{
    client: {
      clientProperties: {
        nodes: { id: string; address: { street1?: string | null; postalCode?: string | null } | null }[];
      };
    } | null;
  }>(
    `query ClientProperties($id: EncodedId!) {
      client(id: $id) { clientProperties(first: 50) { nodes { id address { street1 postalCode } } } }
    }`,
    { id: clientId },
  );
  const match = existing.client?.clientProperties.nodes.find(
    (p) =>
      norm(p.address?.street1) === norm(address.street) &&
      norm(p.address?.postalCode) === norm(address.zip),
  );
  if (match) return match.id;

  const created = await jobberGql<{
    propertyCreate: { properties: { id: string }[]; userErrors: UserError[] };
  }>(
    `mutation CreateProperty($clientId: EncodedId!, $input: PropertyCreateInput!) {
      propertyCreate(clientId: $clientId, input: $input) { properties { id } userErrors { message path } }
    }`,
    { clientId, input: { properties: [{ address: toJobberAddress(address) }] } },
  );
  assertNoUserErrors("propertyCreate", created.propertyCreate.userErrors);
  const id = created.propertyCreate.properties[0]?.id;
  if (!id) throw new Error("propertyCreate returned no property");
  return id;
}

/**
 * Creates a Request for the client. The booking details go in the request's
 * notes so Leo sees everything the customer picked when building the quote.
 */
export async function createRequest(input: {
  clientId: string;
  propertyId?: string;
  title: string;
  details: string;
}): Promise<{ id: string; url?: string }> {
  const created = await jobberGql<{
    requestCreate: {
      request: { id: string; jobberWebUri?: string } | null;
      userErrors: UserError[];
    };
  }>(
    `mutation CreateRequest($input: RequestCreateInput!) {
      requestCreate(input: $input) { request { id jobberWebUri } userErrors { message path } }
    }`,
    {
      input: {
        clientId: input.clientId,
        title: input.title,
        ...(input.propertyId ? { propertyId: input.propertyId } : {}),
      },
    },
  );
  assertNoUserErrors("requestCreate", created.requestCreate.userErrors);
  const request = created.requestCreate.request;
  if (!request) throw new Error("requestCreate returned no request");

  try {
    const note = await jobberGql<{
      requestCreateNote: { userErrors: UserError[] };
    }>(
      `mutation AddNote($requestId: EncodedId!, $input: RequestCreateNoteInput!) {
        requestCreateNote(requestId: $requestId, input: $input) { userErrors { message path } }
      }`,
      { requestId: request.id, input: { message: input.details } },
    );
    assertNoUserErrors("requestCreateNote", note.requestCreateNote.userErrors);
  } catch (err) {
    // The request exists; the e-mail to Leo still carries every detail.
    console.error("[jobber] could not attach details note", err);
  }

  return { id: request.id, url: request.jobberWebUri };
}
