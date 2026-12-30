import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyCronSecret, sendTelegramMessage } from "@/features/reminders/telegram";

export const dynamic = "force-dynamic";

/**
 * Scheduled job endpoint (Vercel Cron or external scheduler) protected by CRON_SECRET.
 * Fetches due pending reminders and delivers Telegram alerts for users who enabled them.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? request.headers.get("x-cron-secret");

  if (!verifyCronSecret(authHeader, process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "Server cron database credentials are not configured." },
      { status: 503 }
    );
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const nowIso = new Date().toISOString();
  const { data: dueReminders, error } = await admin
    .from("reminders")
    .select("id, user_id, title, remind_at, notes, channel")
    .eq("status", "pending")
    .lte("remind_at", nowIso)
    .limit(100);

  if (error) {
    return NextResponse.json({ error: "Failed to query due reminders." }, { status: 500 });
  }

  const reminders = dueReminders ?? [];
  if (reminders.length === 0) {
    return NextResponse.json({ ok: true, processed: 0, sentTelegram: 0 });
  }

  const userIds = Array.from(new Set(reminders.map((r) => r.user_id)));
  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, telegram_chat_id, telegram_enabled")
    .in("user_id", userIds);

  const profileMap = new Map((profiles ?? []).map((p) => [p.user_id, p]));

  let sentTelegram = 0;
  let markedSent = 0;

  for (const reminder of reminders) {
    const profile = profileMap.get(reminder.user_id);
    const wantsTelegram =
      (reminder.channel === "telegram" || reminder.channel === "both") &&
      profile?.telegram_enabled &&
      Boolean(profile.telegram_chat_id);

    if (wantsTelegram && profile?.telegram_chat_id) {
      const msg = [`PathTracker Reminder`, reminder.title, reminder.notes ? reminder.notes : null]
        .filter(Boolean)
        .join("\n");

      const delivery = await sendTelegramMessage(profile.telegram_chat_id, msg);
      if (delivery.ok) {
        sentTelegram += 1;
      }
    }

    const { error: updateErr } = await admin
      .from("reminders")
      .update({ status: "sent", sent_at: nowIso })
      .eq("id", reminder.id);

    if (!updateErr) {
      markedSent += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    processed: markedSent,
    sentTelegram,
  });
}
