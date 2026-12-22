import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Practice",
  description: "DSA coding, MTO aptitude, SQL, and interview practice logs.",
};

export default async function PracticePage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let sessions = 0;
  let totalMinutes = 0;
  let latestDate = "—";

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("practice_logs")
      .select("date, minutes")
      .eq("user_id", user.id)
      .order("date", { ascending: false });
    const rows = data ?? [];
    sessions = rows.length;
    totalMinutes = rows.reduce((sum, r) => sum + Number(r.minutes ?? 0), 0);
    latestDate = rows[0]?.date ?? "—";
  }

  return (
    <WorkspaceSectionPage
      overline="Deliberate Practice"
      title="Practice & Aptitude Logs"
      description="Log DSA coding, MTO analytical/verbal tests, SQL queries, ERP/SAP study, and IELTS preparation."
      stats={[
        { label: "Practice Sessions", value: sessions },
        { label: "Total Practice Time", value: `${Math.round((totalMinutes / 60) * 10) / 10}h` },
        { label: "Last Session", value: latestDate },
      ]}
      emptyTitle={
        sessions === 0
          ? "No practice sessions logged yet"
          : `${sessions} practice sessions (${totalMinutes} mins)`
      }
      emptyDescription="Use Log Practice on Home to build your daily streak and populate the 7-day cadence chart."
    />
  );
}
