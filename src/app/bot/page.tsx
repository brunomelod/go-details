import type { Metadata } from "next";
import { cookies } from "next/headers";
import { BOT_ADMIN_COOKIE, tokenValid } from "@/lib/bot-admin";
import { REPLY_DELAYS, getBotSwitch, getReplyDelay, listConversations } from "@/lib/sms-store";
import { forget, setBot, setDelay } from "./actions";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "SMS bot · Go Details",
  robots: { index: false, follow: false },
};

const mountain = (d: Date) =>
  d.toLocaleString("en-US", {
    timeZone: "America/Denver",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** "+19705550100" → "(970) 555-0100"; "contact:jane" → "Jane (contact)". */
function label(id: string) {
  const m = id.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  if (m) return `(${m[1]}) ${m[2]}-${m[3]}`;
  if (id.startsWith("contact:")) return `${id.slice(8)} (contact)`;
  return id;
}

/** Off "until you turn it back on" is stored as 30 days; don't show that date. */
const looksIndefinite = (until: Date) => until.getTime() - Date.now() > 29 * 24 * 3600_000;

export default async function BotPage() {
  const signedIn = tokenValid((await cookies()).get(BOT_ADMIN_COOKIE)?.value);

  return (
    <main className="flex min-h-screen flex-col items-center bg-page px-5 py-10 text-foreground">
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <h1 className="text-2xl font-semibold">SMS bot · 5446</h1>
        {signedIn ? <Switch /> : <LoginForm />}
      </div>
    </main>
  );
}

async function Switch() {
  const [sw, delay, conversations] = await Promise.all([getBotSwitch(), getReplyDelay(), listConversations(15)]);
  return (
    <>
      <div
        className={`flex w-full flex-col items-center gap-1 rounded-2xl border px-5 py-6 ${
          sw.on ? "border-green-500/40 bg-green-500/10" : "border-red-500/40 bg-red-500/10"
        }`}
      >
        <span className={`text-4xl font-bold ${sw.on ? "text-green-500" : "text-red-500"}`}>
          {sw.on ? "ON" : "OFF"}
        </span>
        <span className="text-center text-sm text-muted">
          {sw.on
            ? "The bot is answering texts to 5446."
            : looksIndefinite(sw.until!)
              ? "The bot is quiet. You answer every text yourself."
              : `The bot is quiet until ${mountain(sw.until!)} (Colorado time).`}
        </span>
      </div>

      {sw.on ? (
        <div className="flex w-full flex-col gap-3">
          <form action={setBot}>
            <input type="hidden" name="to" value="off" />
            <button className="w-full rounded-2xl bg-red-600 px-4 py-5 text-xl font-semibold text-white">
              Turn bot OFF
            </button>
          </form>
          <p className="text-center text-sm text-muted">or off for a while, then it turns itself back on:</p>
          <div className="grid grid-cols-3 gap-2">
            {[2, 4, 8].map((h) => (
              <form key={h} action={setBot}>
                <input type="hidden" name="to" value="off" />
                <input type="hidden" name="hours" value={h} />
                <button className="w-full rounded-xl border border-border bg-card px-2 py-3 font-semibold">
                  {h} h
                </button>
              </form>
            ))}
          </div>
        </div>
      ) : (
        <form action={setBot} className="w-full">
          <input type="hidden" name="to" value="on" />
          <button className="w-full rounded-2xl bg-green-600 px-4 py-5 text-xl font-semibold text-white">
            Turn bot ON
          </button>
        </form>
      )}

      <section className="flex w-full flex-col gap-2 border-t border-border pt-5">
        <h2 className="text-center text-sm font-semibold">Reply after</h2>
        <p className="text-center text-xs text-muted">
          Wait before the bot answers, so replies don&apos;t look instant.
        </p>
        <div className="grid grid-cols-4 gap-2">
          {REPLY_DELAYS.map((s) => (
            <form key={s} action={setDelay}>
              <input type="hidden" name="seconds" value={s} />
              <button
                aria-pressed={delay === s}
                className={`w-full rounded-xl border px-1 py-3 text-sm font-semibold ${
                  delay === s ? "border-accent bg-accent text-accent-fg" : "border-border bg-card"
                }`}
              >
                {s === 0 ? "Now" : `${s} s`}
              </button>
            </form>
          ))}
        </div>
      </section>

      <section className="flex w-full flex-col gap-2 border-t border-border pt-5">
        <h2 className="text-center text-sm font-semibold">Recent conversations</h2>
        <p className="text-center text-xs text-muted">
          Forget wipes what the bot remembers about that number, so the next text starts fresh.
        </p>
        {conversations.length === 0 ? (
          <p className="text-center text-sm text-muted">No conversations yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {conversations.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{label(c.id)}</p>
                  <p className="truncate text-xs text-muted">
                    {c.last ? `${mountain(new Date(c.last.at))} · ` : ""}
                    {c.lastCustomer?.text.replace(/^\[[^\]]*\]\s*/, "") ?? "—"}
                  </p>
                </div>
                <form action={forget}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-red-500">
                    Forget
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-center text-xs text-muted">
        Tip: add this page to the Home Screen (Share → Add to Home Screen).
      </p>
    </>
  );
}
