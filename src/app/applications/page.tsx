import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadApplicationsBoard } from "@/features/applications/queries";
import { ApplicationsBoard } from "@/features/applications/components/applications-board";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Applications",
  description: "Kanban pipeline for job applications from Saved to Offer.",
};

export default async function ApplicationsPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const applications = await loadApplicationsBoard(user.id);

  return <ApplicationsBoard initialApplications={applications} />;
}
