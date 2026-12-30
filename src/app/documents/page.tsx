import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadDocumentsData } from "@/features/documents/queries";
import { DocumentsWorkspace } from "@/features/documents/components/documents-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Documents",
  description: "Private document vault for CV versions, transcripts, and certificates.",
};

export default async function DocumentsPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const documents = await loadDocumentsData(user.id);

  return <DocumentsWorkspace initialDocuments={documents} />;
}
