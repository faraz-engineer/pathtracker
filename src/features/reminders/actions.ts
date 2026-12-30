"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { telegramSettingsSchema, validateServerInput } from "@/lib/validations/entities";
import { sendTelegramMessage } from "@/features/reminders/telegram";

export interface ReminderActionResult {
  ok: boolean;
  error?: string;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: ReminderActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`reminders:${scope}:${clientIp}`, API_MUTATION_LIMIT);
  if (!limit.allowed) {
    return {
      ok: false,
      result: { ok: false, error: "Too many requests. Please wait a moment." },
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, result: { ok: false, error: "Authentication required." } };
  }

  return { ok: true, userId: user.id };
}

export async function updateReminderStatusAction(
  id: string,
  status: "dismissed" | "completed"
): Promise<ReminderActionResult> {
  const auth = await authorize("status");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid reminder identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("reminders")
    .update({ status })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to update reminder." };
  }

  revalidatePath("/");
  revalidatePath("/jobs");
  return { ok: true };
}

export async function updateTelegramSettingsAction(input: unknown): Promise<ReminderActionResult> {
  const auth = await authorize("telegram-settings");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(telegramSettingsSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      telegram_chat_id: validated.data.telegramChatId,
      telegram_enabled: validated.data.telegramEnabled,
    })
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to save Telegram settings." };
  }

  revalidatePath("/settings");
  revalidatePath("/jobs");
  return { ok: true };
}

export async function sendTestTelegramAction(): Promise<ReminderActionResult> {
  const auth = await authorize("telegram-test");
  if (!auth.ok) return auth.result;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("telegram_chat_id")
    .eq("user_id", auth.userId)
    .maybeSingle();

  const chatId = data?.telegram_chat_id;
  if (!chatId) {
    return { ok: false, error: "Save a Telegram Chat ID first." };
  }

  return sendTelegramMessage(
    chatId,
    "PathTracker: Telegram deadline notifications are connected and active."
  );
}
