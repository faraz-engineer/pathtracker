import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CareersMonitorItem } from "@/features/monitors/types";

export async function loadCareersMonitors(userId: string): Promise<CareersMonitorItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("careers_page_monitors")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  return (data ?? []) as CareersMonitorItem[];
}
