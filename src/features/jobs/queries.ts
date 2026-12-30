import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { JobPosting } from "@/features/jobs/types";

export async function loadJobsPageData(userId: string): Promise<JobPosting[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const [jobsRes, appsRes] = await Promise.all([
    supabase
      .from("job_postings")
      .select("*")
      .eq("user_id", userId)
      .order("deadline", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase.from("applications").select("id, job_posting_id").eq("user_id", userId),
  ]);

  const appByJobId = new Map((appsRes.data ?? []).map((a) => [a.job_posting_id, a.id]));

  return (jobsRes.data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    company: row.company,
    title: row.title,
    url: row.url ?? null,
    location: row.location ?? "",
    country: row.country ?? "Pakistan",
    category: row.category,
    deadline: row.deadline ?? null,
    status: row.status,
    notes: row.notes ?? "",
    created_at: row.created_at,
    updated_at: row.updated_at,
    application_id: appByJobId.get(row.id) ?? null,
  })) as JobPosting[];
}
