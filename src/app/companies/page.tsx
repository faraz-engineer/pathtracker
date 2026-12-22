import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Companies",
  description: "Target employers, CGPA cutoffs, and hiring calendars.",
};

export default async function CompaniesPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let total = 0;
  let pkCount = 0;
  let intlCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("companies").select("track").eq("user_id", user.id);
    const rows = data ?? [];
    total = rows.length;
    pkCount = rows.filter((r) => r.track === "pakistan_mto").length;
    intlCount = rows.filter((r) => r.track === "international_graduate").length;
  }

  return (
    <WorkspaceSectionPage
      overline="Target Employers"
      title="Companies"
      description="Maintain eligibility criteria, CGPA cutoffs, age limits, and typical hiring months for FFC, Fatima Fertilizer, HUBCO, PARCO, and global employers."
      stats={[
        { label: "Target Companies", value: total },
        { label: "Pakistan MTO", value: pkCount },
        { label: "International", value: intlCount },
      ]}
      emptyTitle={
        total === 0 ? "No target companies added yet" : `${total} target companies stored`
      }
      emptyDescription="Your company watchlist and eligibility notes will appear here as you populate your targets."
    />
  );
}
