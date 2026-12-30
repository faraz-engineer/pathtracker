import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  INITIAL_INTERNATIONAL_SEED,
  INTERNATIONAL_COUNTRIES,
  type CountryChecklistItem,
  type InternationalCountry,
  type InternationalCountryPlan,
  type InternationalJobMatch,
} from "@/features/international/types";

export async function ensureInternationalSeeded(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("international_readiness")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error || (count ?? 0) > 0) return;

  await supabase.from("international_readiness").insert(
    INITIAL_INTERNATIONAL_SEED.map((item) => ({
      user_id: userId,
      country: item.country,
      visa_notes: item.visa_notes,
      language_to_learn: item.language_to_learn,
      relevant_certifications: item.relevant_certifications,
      checklist: item.checklist,
      notes: item.notes,
    }))
  );
}

export async function loadInternationalData(userId: string): Promise<{
  plans: InternationalCountryPlan[];
  jobs: InternationalJobMatch[];
}> {
  if (!isSupabaseConfigured()) {
    return { plans: [], jobs: [] };
  }

  await ensureInternationalSeeded(userId);

  const supabase = await createSupabaseServerClient();
  const [plansRes, jobsRes] = await Promise.all([
    supabase.from("international_readiness").select("*").eq("user_id", userId),
    supabase
      .from("job_postings")
      .select("id, company, title, country, deadline, url")
      .eq("user_id", userId)
      .in("country", [...INTERNATIONAL_COUNTRIES])
      .order("deadline", { ascending: true, nullsFirst: false }),
  ]);

  const orderMap = new Map(INTERNATIONAL_COUNTRIES.map((c, idx) => [c, idx]));

  const plans: InternationalCountryPlan[] = (plansRes.data ?? [])
    .map((row) => ({
      id: row.id,
      user_id: row.user_id,
      country: row.country as InternationalCountry,
      visa_notes: row.visa_notes ?? "",
      language_to_learn: row.language_to_learn ?? "",
      relevant_certifications: Array.isArray(row.relevant_certifications)
        ? row.relevant_certifications
        : [],
      checklist: Array.isArray(row.checklist) ? (row.checklist as CountryChecklistItem[]) : [],
      notes: row.notes ?? "",
      updated_at: row.updated_at,
    }))
    .sort((a, b) => (orderMap.get(a.country) ?? 99) - (orderMap.get(b.country) ?? 99));

  return {
    plans,
    jobs: (jobsRes.data ?? []) as InternationalJobMatch[],
  };
}
