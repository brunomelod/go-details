"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="flex w-full flex-col gap-3">
      <label htmlFor="password" className="text-sm text-muted">
        Paste the bot password (the same one used in the iPhone shortcut). You only do this once on this phone.
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className="rounded-xl border border-border bg-card px-4 py-3 text-base text-foreground"
      />
      {state.error ? <p className="text-sm text-red-500">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-fg disabled:opacity-60"
      >
        {pending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
