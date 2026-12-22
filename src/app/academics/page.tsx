import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Academics",
  description: "BS Computer Science semester GPA and credit hours.",
};

export default async function AcademicsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let semestersCount = 0;
  let totalCredits = 0;
  let cumulativeGpa = "0.00";

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("cgpa_semesters")
      .select("gpa, credit_hours")
      .eq("user_id", user.id);
    const rows = data ?? [];
    semestersCount = rows.length;
    totalCredits = rows.reduce((sum, r) => sum + Number(r.credit_hours ?? 0), 0);
    if (totalCredits > 0) {
      const weighted = rows.reduce(
        (sum, r) => sum + Number(r.gpa ?? 0) * Number(r.credit_hours ?? 0),
        0
      );
      cumulativeGpa = (weighted / totalCredits).toFixed(2);
    }
  }

  return (
    <WorkspaceSectionPage
      overline="BS Computer Science"
      title="Academics & CGPA"
      description="Track semester-by-semester GPA and credit hours toward your December 2028 graduation target."
      stats={[
        { label: "Semesters Logged", value: semestersCount },
        { label: "Total Credit Hours", value: totalCredits },
        { label: "Cumulative GPA", value: cumulativeGpa },
      ]}
      emptyTitle={
        semestersCount === 0
          ? "No semester records logged yet"
          : `${semestersCount} semesters logged (${cumulativeGpa} CGPA)`
      }
      emptyDescription="Keep your CGPA above MTO and international graduate cutoffs by tracking each completed semester."
    />
  );
}
