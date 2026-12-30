import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadRoadmapData } from "@/features/roadmap/queries";
import { RoadmapWorkspace } from "@/features/roadmap/components/roadmap-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "2026–2028 visual roadmap across Foundation, Skill Building, Final Year, Application Season, and Post-Graduation.",
};

export default async function RoadmapPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { milestones } = await loadRoadmapData(user.id);

  return <RoadmapWorkspace initialMilestones={milestones} />;
}
