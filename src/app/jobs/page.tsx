import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadJobsPageData } from "@/features/jobs/queries";
import { JobsWorkspace } from "@/features/jobs/components/jobs-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Jobs",
  description: "Track IT MTO and international graduate job postings and deadlines.",
};

export default async function JobsPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const jobs = await loadJobsPageData(user.id);
  const serverNowIso = new Date().toISOString();

  return <JobsWorkspace initialJobs={jobs} serverNowIso={serverNowIso} />;
}
