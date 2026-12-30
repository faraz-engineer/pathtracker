import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { INITIAL_COMPANIES_SEED, type CompanyItem } from "@/features/companies/types";

export async function ensureCompaniesSeeded(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("companies")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error || (count ?? 0) > 0) return;

  await supabase.from("companies").insert(
    INITIAL_COMPANIES_SEED.map((c) => ({
      user_id: userId,
      name: c.name,
      track: c.track,
      country: c.country,
      sector: c.sector,
      eligibility_notes: c.eligibility_notes,
      cgpa_requirement: c.cgpa_requirement,
      age_limit: c.age_limit,
      typical_hiring_months: c.typical_hiring_months,
      hiring_months: c.hiring_months,
      test_pattern: c.test_pattern,
      notes: c.notes,
      careers_page_url: c.careers_page_url,
      priority: c.priority,
    }))
  );
}

export async function loadCompaniesData(userId: string): Promise<CompanyItem[]> {
  if (!isSupabaseConfigured()) return [];

  await ensureCompaniesSeeded(userId);

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("companies")
    .select("*")
    .eq("user_id", userId)
    .order("priority", { ascending: true })
    .order("name", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    track: row.track,
    country: row.country,
    sector: row.sector ?? "",
    eligibility_notes: row.eligibility_notes ?? "",
    cgpa_requirement:
      row.cgpa_requirement === null || row.cgpa_requirement === undefined
        ? null
        : Number(row.cgpa_requirement),
    age_limit: row.age_limit ?? null,
    typical_hiring_months: row.typical_hiring_months ?? "",
    hiring_months: Array.isArray(row.hiring_months) ? row.hiring_months : [],
    test_pattern: row.test_pattern ?? "",
    notes: row.notes ?? "",
    careers_page_url: row.careers_page_url ?? null,
    priority: row.priority ?? 2,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}
