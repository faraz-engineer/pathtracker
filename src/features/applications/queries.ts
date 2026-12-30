import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  ApplicationCardItem,
  ApplicationStage,
  StageHistoryEntry,
} from "@/features/applications/types";

export async function loadApplicationsBoard(userId: string): Promise<ApplicationCardItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("applications")
    .select(
      `
      id, user_id, job_posting_id, stage, applied_at, interview_date, test_date,
      contact_person, documents_used, next_step, notes, stage_history, sort_order,
      created_at, updated_at,
      job_postings ( company, title, country, deadline, url )
    `
    )
    .eq("user_id", userId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => {
    const joined = Array.isArray(row.job_postings) ? row.job_postings[0] : row.job_postings;
    const history = Array.isArray(row.stage_history)
      ? (row.stage_history as StageHistoryEntry[])
      : [];

    return {
      id: row.id,
      user_id: row.user_id,
      job_posting_id: row.job_posting_id,
      stage: row.stage as ApplicationStage,
      applied_at: row.applied_at ?? null,
      interview_date: row.interview_date ?? null,
      test_date: row.test_date ?? null,
      contact_person: row.contact_person ?? "",
      documents_used: Array.isArray(row.documents_used) ? row.documents_used : [],
      next_step: row.next_step ?? "",
      notes: row.notes ?? "",
      stage_history: history,
      sort_order: row.sort_order ?? 0,
      created_at: row.created_at,
      updated_at: row.updated_at,
      job: {
        company: joined?.company ?? "Target Company",
        title: joined?.title ?? "Role",
        country: joined?.country ?? "Pakistan",
        deadline: joined?.deadline ?? null,
        url: joined?.url ?? null,
      },
    };
  });
}
