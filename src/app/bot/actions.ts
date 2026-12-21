"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { BOT_ADMIN_COOKIE, BOT_ADMIN_MAX_AGE, adminToken, passwordMatches, tokenValid } from "@/lib/bot-admin";
import { forgetConversation, setReplyDelay, turnBotOff, turnBotOn } from "@/lib/sms-store";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!passwordMatches(String(form.get("password") ?? ""))) return { error: "Wrong password." };
  (await cookies()).set(BOT_ADMIN_COOKIE, adminToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/bot",
    maxAge: BOT_ADMIN_MAX_AGE,
  });
  revalidatePath("/bot");
  return {};
}

async function requireAdmin() {
  if (!tokenValid((await cookies()).get(BOT_ADMIN_COOKIE)?.value)) throw new Error("Not signed in");
}

export async function setBot(form: FormData) {
  await requireAdmin();
  if (form.get("to") === "on") await turnBotOn();
  else {
    const hours = Number(form.get("hours"));
    await turnBotOff(hours > 0 ? hours : undefined);
  }
  revalidatePath("/bot");
}

export async function setDelay(form: FormData) {
  await requireAdmin();
  await setReplyDelay(Number(form.get("seconds")));
  revalidatePath("/bot");
}

export async function forget(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (id) await forgetConversation(id);
  revalidatePath("/bot");
}
