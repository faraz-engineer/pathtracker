import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadSkillsAndCertsData } from "@/features/skills/queries";
import { SkillsWorkspace } from "@/features/skills/components/skills-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Skills & Certifications",
  description: "Track technical skills, levels, certifications, and certificate metadata.",
};

export default async function SkillsPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { skills, certifications } = await loadSkillsAndCertsData(user.id);

  return <SkillsWorkspace initialSkills={skills} initialCertifications={certifications} />;
}
