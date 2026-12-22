import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Applications",
  description: "Application pipeline stages from saved to offer.",
};

export default async function ApplicationsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let total = 0;
  let active = 0;
  let offers = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("applications").select("stage").eq("user_id", user.id);
    const rows = data ?? [];
    total = rows.length;
    active = rows.filter((r) => ["applied", "test", "interview"].includes(r.stage)).length;
    offers = rows.filter((r) => r.stage === "offer").length;
  }

  return (
    <WorkspaceSectionPage
      overline="Pipeline Stages"
      title="Applications"
      description="Track active applications across saved, applied, aptitude test, interview, and offer stages."
      stats={[
        { label: "Total Applications", value: total },
        { label: "In Test / Interview", value: active },
        { label: "Offers", value: offers },
      ]}
      emptyTitle={
        total === 0 ? "No applications submitted yet" : `${total} applications tracked in Supabase`
      }
      emptyDescription="Link applications to saved job postings as MTO and graduate hiring windows open."
    />
  );
}
