// Prints the Jobber GraphQL input types the booking integration uses.
// Usage: node --env-file=.env.local scripts/jobber-schema.mjs
const version = process.env.JOBBER_API_VERSION || "2026-11-26";
const tok = await fetch("https://api.getjobber.com/api/oauth/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    client_id: process.env.JOBBER_CLIENT_ID,
    client_secret: process.env.JOBBER_CLIENT_SECRET,
    grant_type: "refresh_token",
    refresh_token: process.env.JOBBER_REFRESH_TOKEN,
  }),
}).then((r) => r.json());
if (!tok.access_token) throw new Error("token refresh failed");

const gql = (query) =>
  fetch("https://api.getjobber.com/api/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tok.access_token}`,
      "X-JOBBER-GRAPHQL-VERSION": version,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  }).then((r) => r.json());

const typeName = (t) => (t ? (t.name ?? `${t.kind}<${typeName(t.ofType)}>`) : "?");
for (const name of [
  "ClientCreateInput", "EmailCreateAttributes", "PhoneNumberCreateAttributes",
  "AddressAttributes", "RequestCreateInput", "RequestCreateNoteInput",
]) {
  const r = await gql(`{ __type(name: "${name}") { inputFields { name type { kind name ofType { kind name ofType { kind name ofType { kind name } } } } } } }`);
  console.log(`\n${name}:`, r.data?.__type?.inputFields?.map((f) => `${f.name}: ${typeName(f.type)}`).join(", ") ?? "(not found)");
}
const m = await gql(`{ __schema { mutationType { fields { name args { name type { kind name ofType { kind name ofType { kind name } } } } } } } }`);
console.log("\nMutations (client/request/note):");
for (const f of m.data.__schema.mutationType.fields.filter((f) => /^(client|request)/i.test(f.name) && /create|note/i.test(f.name))) {
  console.log(` ${f.name}(${f.args.map((a) => `${a.name}: ${typeName(a.type)}`).join(", ")})`);
}
const q = await gql(`{ __schema { queryType { fields { name args { name } } } } }`);
console.log("\nclients query args:", q.data.__schema.queryType.fields.find((f) => f.name === "clients")?.args.map((a) => a.name).join(", "));
