import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
  description: "Profile, graduation target, and security preferences.",
};

export default async function SettingsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let graduationDate = "2028-12-20";
  let targetCgpa = "3.50";

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("profiles")
      .select("graduation_date, target_cgpa")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data?.graduation_date) graduationDate = data.graduation_date;
    if (data?.target_cgpa !== undefined && data?.target_cgpa !== null) {
      targetCgpa = Number(data.target_cgpa).toFixed(2);
    }
  }

  return (
    <WorkspaceSectionPage
      overline="Workspace"
      title="Settings & Profile"
      description="Manage your BS Computer Science graduation date, FFC apprenticeship details, and account security."
      stats={[
        { label: "Account Email", value: user.email ?? "Authenticated" },
        { label: "Graduation Target", value: graduationDate },
        { label: "Target CGPA", value: targetCgpa },
      ]}
      emptyTitle="Account & Security Active"
      emptyDescription="Your session is protected by Supabase Auth (@supabase/ssr), Postgres RLS, and strict HTTP security headers."
    />
  );
}
