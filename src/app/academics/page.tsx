import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadAcademicsData } from "@/features/academics/queries";
import { AcademicsWorkspace } from "@/features/academics/components/academics-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Academics",
  description: "Weighted CGPA tracker, GPA trend chart, and Target CGPA calculator.",
};

export default async function AcademicsPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { semesters, targetCgpa } = await loadAcademicsData(user.id);

  return <AcademicsWorkspace initialSemesters={semesters} defaultTargetCgpa={targetCgpa} />;
}
