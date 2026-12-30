import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendTelegramMessage, verifyCronSecret } from "@/features/reminders/telegram";
import { checkCareersPage, isMonitorDue } from "@/features/monitors/checker";
import type { CareersMonitorItem } from "@/features/monitors/types";

export const dynamic = "force-dynamic";

/**
 * Scheduled job endpoint (Vercel Cron or external scheduler) protected by CRON_SECRET.
 * Runs at most once every 12h or 24h per URL, checks robots.txt, hashes visible text,
 * and creates an in-app notification + Telegram alert when a careers page changes.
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

  const { data: monitors, error } = await admin
    .from("careers_page_monitors")
    .select("*")
    .eq("enabled", true)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: "Failed to query careers monitors." }, { status: 500 });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const dueMonitors = ((monitors ?? []) as CareersMonitorItem[]).filter((m) =>
    isMonitorDue(m, now)
  );

  if (dueMonitors.length === 0) {
    return NextResponse.json({ ok: true, checked: 0, changed: 0, sentTelegram: 0 });
  }

  const userIds = Array.from(new Set(dueMonitors.map((m) => m.user_id)));
  const { data: profiles } = await admin
    .from("profiles")
    .select("user_id, telegram_chat_id, telegram_enabled")
    .in("user_id", userIds);

  const profileMap = new Map((profiles ?? []).map((p) => [p.user_id, p]));

  let checked = 0;
  let changedCount = 0;
  let sentTelegram = 0;

  for (const monitor of dueMonitors) {
    const result = await checkCareersPage(monitor);
    checked += 1;

    await admin
      .from("careers_page_monitors")
      .update({
        last_checked_at: nowIso,
        last_changed_at: result.changed ? nowIso : monitor.last_changed_at,
        last_hash: result.hash,
        last_snapshot: result.snapshot,
        last_status: result.status,
        last_http_status: result.httpStatus,
        last_error: result.error.slice(0, 500),
      })
      .eq("id", monitor.id);

    if (result.changed) {
      changedCount += 1;

      await admin.from("reminders").insert({
        user_id: monitor.user_id,
        title: "Careers page changed, please check it",
        remind_at: nowIso,
        status: "pending",
        channel: "both",
        notes: `${monitor.company_name} — ${monitor.careers_url}`,
      });

      const profile = profileMap.get(monitor.user_id);
      if (profile?.telegram_enabled && profile.telegram_chat_id) {
        const message = [
          "Careers page changed, please check it",
          `${monitor.company_name}`,
          monitor.careers_url,
        ].join("\n");
        const delivery = await sendTelegramMessage(profile.telegram_chat_id, message);
        if (delivery.ok) {
          sentTelegram += 1;
        }
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checked,
    changed: changedCount,
    sentTelegram,
  });
}
