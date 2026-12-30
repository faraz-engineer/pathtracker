import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { DocumentItem } from "@/features/documents/validation";

export async function loadDocumentsData(userId: string): Promise<DocumentItem[]> {
  if (!isSupabaseConfigured()) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => ({
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    doc_type: row.doc_type,
    file_name: row.file_name,
    mime_type: row.mime_type,
    size_bytes: Number(row.size_bytes ?? 0),
    storage_path: row.storage_path ?? "",
    external_url: row.external_url ?? null,
    version_label: row.version_label ?? "v1.0",
    notes: row.notes ?? "",
    created_at: row.created_at,
  }));
}
