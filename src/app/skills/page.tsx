import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Skills & Certifications",
  description: "Technical competency matrix and certification progress.",
};

export default async function SkillsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let skillsCount = 0;
  let avgProgress = 0;
  let certsCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const [skillsRes, certsRes] = await Promise.all([
      supabase.from("skills").select("progress").eq("user_id", user.id),
      supabase.from("certifications").select("id").eq("user_id", user.id),
    ]);
    const skills = skillsRes.data ?? [];
    skillsCount = skills.length;
    avgProgress =
      skillsCount === 0
        ? 0
        : Math.round(skills.reduce((sum, s) => sum + Number(s.progress ?? 0), 0) / skillsCount);
    certsCount = (certsRes.data ?? []).length;
  }

  return (
    <WorkspaceSectionPage
      overline="Competency Matrix"
      title="Skills & Certifications"
      description="Measure CS core, Enterprise IT/ERP, Industrial OT, and leadership readiness alongside active certifications."
      stats={[
        { label: "Tracked Skills", value: skillsCount },
        { label: "Avg Skill Progress", value: `${avgProgress}%` },
        { label: "Certifications", value: certsCount },
      ]}
      emptyTitle={
        skillsCount === 0
          ? "No skills or certifications tracked yet"
          : `${skillsCount} skills and ${certsCount} certifications tracked`
      }
      emptyDescription="Skills and certifications feed directly into the animated Progress Overview rings on Today."
    />
  );
}
