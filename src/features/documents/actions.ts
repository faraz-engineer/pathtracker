"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { documentMetadataSchema, validateServerInput } from "@/lib/validations/entities";
import { DOCUMENT_BUCKET, validateUploadFile } from "@/features/documents/validation";

export interface DocumentActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: DocumentActionResult<never> }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`documents:${scope}:${clientIp}`, API_MUTATION_LIMIT);
  if (!limit.allowed) {
    return {
      ok: false,
      result: { ok: false, error: "Too many requests. Please wait a moment." },
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, result: { ok: false, error: "Authentication required." } };
  }

  return { ok: true, userId: user.id };
}

export async function createDocumentAction(formData: FormData): Promise<DocumentActionResult> {
  const auth = await authorize("create");
  if (!auth.ok) return auth.result;

  const fileEntry = formData.get("file");
  const hasFile = fileEntry instanceof File && fileEntry.size > 0;

  let storagePath = "";
  let fileName = String(formData.get("fileName") ?? "").trim();
  let mimeType = "application/pdf";
  let sizeBytes = 0;

  const supabase = await createSupabaseServerClient();

  if (hasFile) {
    const fileCheck = validateUploadFile({
      name: fileEntry.name,
      type: fileEntry.type,
      size: fileEntry.size,
    });
    if (!fileCheck.ok) {
      return { ok: false, error: fileCheck.error };
    }

    storagePath = `${auth.userId}/${Date.now()}-${fileCheck.sanitizedName}`;
    fileName = fileCheck.sanitizedName;
    mimeType = fileEntry.type;
    sizeBytes = fileEntry.size;

    const { error: uploadError } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .upload(storagePath, fileEntry, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      return {
        ok: false,
        error: "Unable to upload file to private storage. Check bucket migration.",
      };
    }
  }

  const validated = validateServerInput(documentMetadataSchema, {
    title: formData.get("title"),
    docType: formData.get("docType"),
    fileName: fileName || String(formData.get("title") ?? "document"),
    mimeType,
    sizeBytes,
    storagePath,
    externalUrl: formData.get("externalUrl"),
    versionLabel: formData.get("versionLabel") || "v1.0",
    notes: formData.get("notes"),
  });

  if (!validated.ok) {
    if (storagePath) {
      await supabase.storage.from(DOCUMENT_BUCKET).remove([storagePath]);
    }
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const { error } = await supabase.from("documents").insert({
    user_id: auth.userId,
    title: validated.data.title,
    doc_type: validated.data.docType,
    file_name: validated.data.fileName,
    mime_type: validated.data.mimeType,
    size_bytes: validated.data.sizeBytes,
    storage_path: validated.data.storagePath,
    external_url: validated.data.externalUrl,
    version_label: validated.data.versionLabel,
    notes: validated.data.notes,
  });

  if (error) {
    if (storagePath) {
      await supabase.storage.from(DOCUMENT_BUCKET).remove([storagePath]);
    }
    return { ok: false, error: "Unable to save document record." };
  }

  revalidatePath("/documents");
  return { ok: true };
}

export async function getSignedDocumentUrlAction(
  id: string
): Promise<DocumentActionResult<{ signedUrl: string }>> {
  const auth = await authorize("signed-url");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid document identifier." };

  const supabase = await createSupabaseServerClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path, user_id")
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!doc || !doc.storage_path) {
    return { ok: false, error: "No private stored file found for this document." };
  }

  // Enforce per-user folder prefix defense-in-depth
  if (!doc.storage_path.startsWith(`${auth.userId}/`)) {
    return { ok: false, error: "Access denied." };
  }

  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .createSignedUrl(doc.storage_path, 120);

  if (error || !data?.signedUrl) {
    return { ok: false, error: "Unable to generate signed download URL." };
  }

  return { ok: true, data: { signedUrl: data.signedUrl } };
}

export async function deleteDocumentAction(id: string): Promise<DocumentActionResult> {
  const auth = await authorize("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid document identifier." };

  const supabase = await createSupabaseServerClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (doc?.storage_path && doc.storage_path.startsWith(`${auth.userId}/`)) {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([doc.storage_path]);
  }

  const { error } = await supabase
    .from("documents")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete document." };
  revalidatePath("/documents");
  return { ok: true };
}
