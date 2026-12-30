import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export interface ApprenticeshipLogItem {
  id: string;
  user_id: string;
  date: string;
  title: string;
  description: string;
  skills_used: string[];
  impact: string;
  plant_unit: string;
  hours: number;
  created_at: string;
  updated_at: string;
}

export async function loadApprenticeshipLogs(userId: string): Promise<ApprenticeshipLogItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("apprenticeship_logs")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    date: row.date,
    title: row.title,
    description: row.description,
    skills_used: Array.isArray(row.skills_used) ? row.skills_used : [],
    impact: row.impact ?? "",
    plant_unit: row.plant_unit ?? "FFC",
    hours: Number(row.hours ?? 8),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}
