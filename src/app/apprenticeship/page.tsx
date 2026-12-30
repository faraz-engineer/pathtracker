import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadApprenticeshipLogs } from "@/features/apprenticeship/queries";
import { ApprenticeshipWorkspace } from "@/features/apprenticeship/components/apprenticeship-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apprenticeship",
  description: "Monthly FFC chemical plant apprenticeship logbook with CV bullet generator.",
};

export default async function ApprenticeshipPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const logs = await loadApprenticeshipLogs(user.id);
  const defaultDateIso = format(new Date(), "yyyy-MM-dd");

  return <ApprenticeshipWorkspace initialLogs={logs} defaultDateIso={defaultDateIso} />;
}
