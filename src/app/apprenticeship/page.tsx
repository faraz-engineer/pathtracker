import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apprenticeship",
  description: "FFC chemical plant apprenticeship shift logs and IT/OT observations.",
};

export default async function ApprenticeshipPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let logsCount = 0;
  let totalHours = 0;
  let latestDate = "—";

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("apprenticeship_logs")
      .select("date, hours")
      .eq("user_id", user.id)
      .order("date", { ascending: false });
    const rows = data ?? [];
    logsCount = rows.length;
    totalHours = Math.round(rows.reduce((sum, r) => sum + Number(r.hours ?? 0), 0) * 10) / 10;
    latestDate = rows[0]?.date ?? "—";
  }

  return (
    <WorkspaceSectionPage
      overline="FFC Plant Floor"
      title="Apprenticeship Logbook"
      description="Document plant shifts, DCS/SCADA workflows, SAP PM observations, and STAR interview takeaways."
      stats={[
        { label: "Shift Entries", value: logsCount },
        { label: "Logged Plant Hours", value: `${totalHours}h` },
        { label: "Latest Shift Date", value: latestDate },
      ]}
      emptyTitle={
        logsCount === 0
          ? "No FFC apprenticeship notes yet"
          : `${logsCount} apprenticeship entries (${totalHours}h total)`
      }
      emptyDescription="Use the Log Apprenticeship quick action on Home to record plant shifts and update your weekly activity chart."
    />
  );
}
