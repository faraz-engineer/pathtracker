import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface ReminderRecord {
  id: string;
  user_id: string;
  title: string;
  remind_at: string;
  status: "pending" | "sent" | "dismissed" | "completed";
  job_posting_id: string | null;
  days_before: number | null;
  notes: string;
  created_at: string;
}

export interface TelegramSettings {
  telegramChatId: string;
  telegramEnabled: boolean;
  isBotConfigured: boolean;
}

export async function loadUserReminders(userId: string): Promise<ReminderRecord[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("reminders")
    .select("id, user_id, title, remind_at, status, job_posting_id, days_before, notes, created_at")
    .eq("user_id", userId)
    .in("status", ["pending", "sent"])
    .order("remind_at", { ascending: true })
    .limit(30);

  return (data ?? []) as ReminderRecord[];
}

export async function loadTelegramSettings(userId: string): Promise<TelegramSettings> {
  const isBotConfigured = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
  if (!isSupabaseConfigured()) {
    return { telegramChatId: "", telegramEnabled: false, isBotConfigured };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("telegram_chat_id, telegram_enabled")
    .eq("user_id", userId)
    .maybeSingle();

  return {
    telegramChatId: data?.telegram_chat_id ?? "",
    telegramEnabled: Boolean(data?.telegram_enabled),
    isBotConfigured,
  };
}
