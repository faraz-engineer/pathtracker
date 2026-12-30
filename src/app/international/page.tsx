import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadInternationalData } from "@/features/international/queries";
import { InternationalWorkspace } from "@/features/international/components/international-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "International",
  description:
    "Readiness checklists and graduate targets across UAE, Qatar, Saudi Arabia, Turkey, and China.",
};

export default async function InternationalPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { plans, jobs } = await loadInternationalData(user.id);

  return <InternationalWorkspace initialPlans={plans} matchingJobs={jobs} />;
}
