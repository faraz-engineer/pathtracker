import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { PracticeLogItem } from "@/features/practice/analytics";

export async function loadPracticeLogs(userId: string): Promise<PracticeLogItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("practice_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    minutes: Number(row.minutes),
    score: row.score === null || row.score === undefined ? null : Number(row.score),
    date: row.date,
    notes: row.notes ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}
