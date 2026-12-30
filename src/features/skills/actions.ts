"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { optionalSafeTextSchema, uuidSchema } from "@/lib/validations/common";
import { certificationSchema, skillSchema, validateServerInput } from "@/lib/validations/entities";

export interface SkillsActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const certificationWithFileSchema = certificationSchema.extend({
  certificateFileName: optionalSafeTextSchema({ max: 255, label: "Certificate file name" }),
});

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: SkillsActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`skills:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

function revalidateSkillViews() {
  revalidatePath("/skills");
  revalidatePath("/documents");
  revalidatePath("/");
}

export async function createSkillAction(input: unknown): Promise<SkillsActionResult> {
  const auth = await authorize("create-skill");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(skillSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("skills").insert({
    user_id: auth.userId,
    name: validated.data.name,
    category: validated.data.category,
    target_level: validated.data.targetLevel,
    progress: validated.data.progress,
    evidence_url: validated.data.evidenceUrl,
  });

  if (error) return { ok: false, error: "Unable to create skill." };
  revalidateSkillViews();
  return { ok: true };
}

export async function updateSkillAction(id: string, input: unknown): Promise<SkillsActionResult> {
  const auth = await authorize("update-skill");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid skill identifier." };

  const validated = validateServerInput(skillSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("skills")
    .update({
      name: validated.data.name,
      category: validated.data.category,
      target_level: validated.data.targetLevel,
      progress: validated.data.progress,
      evidence_url: validated.data.evidenceUrl,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update skill." };
  revalidateSkillViews();
  return { ok: true };
}

export async function deleteSkillAction(id: string): Promise<SkillsActionResult> {
  const auth = await authorize("delete-skill");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid skill identifier." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("skills")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete skill." };
  revalidateSkillViews();
  return { ok: true };
}

async function upsertCertificateDocumentMetadata(
  userId: string,
  certName: string,
  fileName: string
) {
  if (!fileName) return;
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("documents")
    .select("id")
    .eq("user_id", userId)
    .eq("doc_type", "certificate")
    .eq("title", certName)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("documents")
      .update({ file_name: fileName })
      .eq("id", existing.id)
      .eq("user_id", userId);
  } else {
    await supabase.from("documents").insert({
      user_id: userId,
      title: certName,
      doc_type: "certificate",
      file_name: fileName,
      mime_type: "application/pdf",
      size_bytes: 0,
      version_label: "v1.0",
    });
  }
}

export async function createCertificationAction(
  input: z.input<typeof certificationWithFileSchema> | unknown
): Promise<SkillsActionResult> {
  const auth = await authorize("create-cert");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(certificationWithFileSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("certifications").insert({
    user_id: auth.userId,
    name: validated.data.name,
    provider: validated.data.provider,
    status: validated.data.status,
    target_date: validated.data.targetDate,
    cost: validated.data.cost,
    currency: validated.data.currency,
    credential_url: validated.data.credentialUrl,
  });

  if (error) return { ok: false, error: "Unable to create certification." };

  if (validated.data.certificateFileName) {
    await upsertCertificateDocumentMetadata(
      auth.userId,
      validated.data.name,
      validated.data.certificateFileName
    );
  }

  revalidateSkillViews();
  return { ok: true };
}

export async function updateCertificationAction(
  id: string,
  input: unknown
): Promise<SkillsActionResult> {
  const auth = await authorize("update-cert");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid certification identifier." };

  const validated = validateServerInput(certificationWithFileSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("certifications")
    .update({
      name: validated.data.name,
      provider: validated.data.provider,
      status: validated.data.status,
      target_date: validated.data.targetDate,
      cost: validated.data.cost,
      currency: validated.data.currency,
      credential_url: validated.data.credentialUrl,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update certification." };

  if (validated.data.certificateFileName) {
    await upsertCertificateDocumentMetadata(
      auth.userId,
      validated.data.name,
      validated.data.certificateFileName
    );
  }

  revalidateSkillViews();
  return { ok: true };
}

export async function deleteCertificationAction(id: string): Promise<SkillsActionResult> {
  const auth = await authorize("delete-cert");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid certification identifier." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("certifications")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete certification." };
  revalidateSkillViews();
  return { ok: true };
}
