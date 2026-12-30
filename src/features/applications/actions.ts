"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { applicationDetailSchema, validateServerInput } from "@/lib/validations/entities";
import {
  APPLICATION_STAGES,
  appendStageHistory,
  type StageHistoryEntry,
} from "@/features/applications/types";

export interface ApplicationsActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const moveStageSchema = z.object({
  id: uuidSchema,
  stage: z.enum(APPLICATION_STAGES),
  sortOrder: z.coerce.number().int().min(0).max(100000).default(0),
});

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: ApplicationsActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`applications:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

function revalidateAppViews() {
  revalidatePath("/applications");
  revalidatePath("/jobs");
}

export async function moveApplicationStageAction(
  input: unknown
): Promise<ApplicationsActionResult> {
  const auth = await authorize("move-stage");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(moveStageSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from("applications")
    .select("stage, stage_history, applied_at")
    .eq("id", validated.data.id)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!current) {
    return { ok: false, error: "Application not found." };
  }

  const nowIso = new Date().toISOString();
  const existingHistory = Array.isArray(current.stage_history)
    ? (current.stage_history as StageHistoryEntry[])
    : [];

  const nextHistory = appendStageHistory(existingHistory, validated.data.stage, nowIso);
  const appliedAt =
    validated.data.stage === "applied" && !current.applied_at
      ? nowIso.slice(0, 10)
      : current.applied_at;

  const { error } = await supabase
    .from("applications")
    .update({
      stage: validated.data.stage,
      sort_order: validated.data.sortOrder,
      stage_history: nextHistory,
      applied_at: appliedAt,
    })
    .eq("id", validated.data.id)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Failed to update application stage." };
  }

  revalidateAppViews();
  return { ok: true };
}

export async function updateApplicationDetailsAction(
  id: string,
  input: unknown
): Promise<ApplicationsActionResult> {
  const auth = await authorize("update-details");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid application identifier." };
  }

  const validated = validateServerInput(applicationDetailSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from("applications")
    .select("stage_history")
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!current) {
    return { ok: false, error: "Application not found." };
  }

  const existingHistory = Array.isArray(current.stage_history)
    ? (current.stage_history as StageHistoryEntry[])
    : [];

  const nextHistory = appendStageHistory(
    existingHistory,
    validated.data.stage,
    new Date().toISOString()
  );

  const { error } = await supabase
    .from("applications")
    .update({
      stage: validated.data.stage,
      applied_at: validated.data.appliedAt,
      interview_date: validated.data.interviewDate,
      test_date: validated.data.testDate,
      contact_person: validated.data.contactPerson,
      documents_used: validated.data.documentsUsed,
      next_step: validated.data.nextStep,
      notes: validated.data.notes,
      stage_history: nextHistory,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to save application details." };
  }

  revalidateAppViews();
  return { ok: true };
}

export async function deleteApplicationAction(id: string): Promise<ApplicationsActionResult> {
  const auth = await authorize("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid application identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("applications")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to delete application." };
  }

  revalidateAppViews();
  return { ok: true };
}
