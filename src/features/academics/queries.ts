import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { SemesterGpaRow } from "@/features/academics/calculations";

export async function loadAcademicsData(userId: string): Promise<{
  semesters: SemesterGpaRow[];
  targetCgpa: number;
}> {
  if (!isSupabaseConfigured()) {
    return { semesters: [], targetCgpa: 3.5 };
  }

  const supabase = await createSupabaseServerClient();
  const [semestersRes, profileRes] = await Promise.all([
    supabase
      .from("cgpa_semesters")
      .select("*")
      .eq("user_id", userId)
      .order("semester_number", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("target_cgpa").eq("user_id", userId).maybeSingle(),
  ]);

  const semesters: SemesterGpaRow[] = (semestersRes.data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    semester: row.semester,
    semester_number: row.semester_number ?? null,
    gpa: Number(row.gpa),
    credit_hours: Number(row.credit_hours),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  return {
    semesters,
    targetCgpa: Number(profileRes.data?.target_cgpa ?? 3.5),
  };
}
