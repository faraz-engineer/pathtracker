import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CertificationItem, SkillItem } from "@/features/skills/types";

export async function loadSkillsAndCertsData(userId: string): Promise<{
  skills: SkillItem[];
  certifications: CertificationItem[];
}> {
  if (!isSupabaseConfigured()) {
    return { skills: [], certifications: [] };
  }

  const supabase = await createSupabaseServerClient();
  const [skillsRes, certsRes, docsRes] = await Promise.all([
    supabase
      .from("skills")
      .select("*")
      .eq("user_id", userId)
      .order("progress", { ascending: false })
      .order("name", { ascending: true }),
    supabase
      .from("certifications")
      .select("*")
      .eq("user_id", userId)
      .order("target_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("documents")
      .select("title, file_name")
      .eq("user_id", userId)
      .eq("doc_type", "certificate"),
  ]);

  const certFileMap = new Map((docsRes.data ?? []).map((d) => [d.title, d.file_name]));

  const certifications: CertificationItem[] = (certsRes.data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    provider: row.provider,
    status: row.status,
    target_date: row.target_date ?? null,
    cost: Number(row.cost ?? 0),
    currency: row.currency,
    credential_url: row.credential_url ?? null,
    certificate_file_name: certFileMap.get(row.name) ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));

  return {
    skills: (skillsRes.data ?? []) as SkillItem[],
    certifications,
  };
}
