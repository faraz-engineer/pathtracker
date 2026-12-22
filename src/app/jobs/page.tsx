import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jobs",
  description: "IT MTO and international graduate job postings.",
};

export default async function JobsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let total = 0;
  let openCount = 0;
  let pkCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("job_postings")
      .select("status, category")
      .eq("user_id", user.id);
    const rows = data ?? [];
    total = rows.length;
    openCount = rows.filter((r) => r.status === "open" || r.status === "watching").length;
    pkCount = rows.filter((r) => r.category === "pakistan_mto").length;
  }

  return (
    <WorkspaceSectionPage
      overline="Opportunity Feed"
      title="Job Postings"
      description="Monitor Pakistan Industrial IT MTO intakes and international graduate roles across UAE, Qatar, Saudi Arabia, Turkey, and China."
      stats={[
        { label: "Tracked Postings", value: total },
        { label: "Open / Watching", value: openCount },
        { label: "Pakistan MTO", value: pkCount },
      ]}
      emptyTitle={
        total === 0 ? "No job postings tracked yet" : `${total} job postings synced from Supabase`
      }
      emptyDescription="Use the Add Job quick action on Home to log openings and monitor deadlines within 14 days."
    />
  );
}
