export const DOCUMENT_BUCKET = "pathtracker-documents";
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const ALLOWED_DOCUMENT_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".docx"] as const;

export type DocumentType =
  | "cv"
  | "transcript"
  | "certificate"
  | "apprenticeship_letter"
  | "passport_visa"
  | "cover_letter"
  | "other";

export const DOC_TYPE_LABEL: Record<DocumentType, string> = {
  cv: "CV / Resume",
  transcript: "Transcript",
  certificate: "Certificate",
  apprenticeship_letter: "Apprenticeship Letter",
  passport_visa: "Passport / Visa",
  cover_letter: "Cover Letter",
  other: "Other",
};

export interface DocumentItem {
  id: string;
  user_id: string;
  title: string;
  doc_type: DocumentType;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  external_url: string | null;
  version_label: string;
  notes: string;
  created_at: string;
}

/**
 * Validates file extension, MIME type, and size (max 10 MB) before private upload.
 */
export function validateUploadFile(file: {
  name: string;
  type: string;
  size: number;
}): { ok: true; sanitizedName: string } | { ok: false; error: string } {
  if (file.size <= 0) {
    return { ok: false, error: "File cannot be empty." };
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return { ok: false, error: "File exceeds the 10 MB maximum size limit." };
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_DOCUMENT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = (ALLOWED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type);

  if (!hasAllowedExt || !hasAllowedMime) {
    return {
      ok: false,
      error: "Only PDF, PNG, JPG, and DOCX files are permitted.",
    };
  }

  const baseName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return { ok: true, sanitizedName: baseName || "document.pdf" };
}
