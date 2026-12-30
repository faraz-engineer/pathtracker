import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { format } from "date-fns";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadPracticeLogs } from "@/features/practice/queries";
import { PracticeWorkspace } from "@/features/practice/components/practice-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Practice Log",
  description:
    "Aptitude, IQ, English, and interview practice tracker with streaks and score trends.",
};

export default async function PracticePage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const now = new Date();
  const logs = await loadPracticeLogs(user.id);

  return (
    <PracticeWorkspace
      initialLogs={logs}
      serverNowIso={now.toISOString()}
      defaultDateIso={format(now, "yyyy-MM-dd")}
    />
  );
}
