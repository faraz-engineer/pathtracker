import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { WorkspaceSectionPage } from "@/components/shared/workspace-section-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Documents",
  description: "CV versions, transcripts, and apprenticeship document metadata.",
};

export default async function DocumentsPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  let docsCount = 0;
  let cvCount = 0;
  let totalKb = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("documents")
      .select("doc_type, size_bytes")
      .eq("user_id", user.id);
    const rows = data ?? [];
    docsCount = rows.length;
    cvCount = rows.filter((r) => r.doc_type === "cv").length;
    totalKb = Math.round(rows.reduce((sum, r) => sum + Number(r.size_bytes ?? 0), 0) / 1024);
  }

  return (
    <WorkspaceSectionPage
      overline="Document Vault"
      title="Documents"
      description="Track metadata and version history for your CV, BS CS transcripts, FFC apprenticeship letters, and certificates."
      stats={[
        { label: "Document Records", value: docsCount },
        { label: "CV Versions", value: cvCount },
        { label: "Indexed Size", value: `${totalKb} KB` },
      ]}
      emptyTitle={
        docsCount === 0 ? "No document metadata indexed yet" : `${docsCount} document records`
      }
      emptyDescription="Document metadata is stored privately under your user_id with Postgres Row Level Security."
    />
  );
}
