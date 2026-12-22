import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Roadmap",
  description: "2026–2028 milestones toward BS Computer Science and Industrial IT MTO.",
};

export default async function RoadmapPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let total = 0;
  let completed = 0;
  let inProgress = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("milestones").select("status").eq("user_id", user.id);
    const rows = data ?? [];
    total = rows.length;
    completed = rows.filter((r) => r.status === "completed").length;
    inProgress = rows.filter((r) => r.status === "in_progress").length;
  }

  return (
    <WorkspaceSectionPage
      overline="2026 – 2028 Horizon"
      title="Roadmap & Milestones"
      description="Track semester milestones across BS Computer Science, FFC apprenticeship, MTO aptitude prep, and international graduate targets."
      stats={[
        { label: "Total Milestones", value: total },
        { label: "In Progress", value: inProgress },
        { label: "Completed", value: completed },
      ]}
      emptyTitle={
        total === 0 ? "No roadmap milestones yet" : `${total} milestones tracked in Supabase`
      }
      emptyDescription="Use Today's Focus and Quick Actions on Home to add tasks linked to your 2028 graduation timeline."
    />
  );
}
