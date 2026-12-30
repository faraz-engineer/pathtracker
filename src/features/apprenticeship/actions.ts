"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { apprenticeshipLogSchema, validateServerInput } from "@/lib/validations/entities";

export interface ApprenticeshipActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: ApprenticeshipActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`apprenticeship:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

function revalidateApprenticeshipViews() {
  revalidatePath("/apprenticeship");
  revalidatePath("/");
}

export async function createApprenticeshipEntryAction(
  input: unknown
): Promise<ApprenticeshipActionResult> {
  const auth = await authorize("create");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(apprenticeshipLogSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("apprenticeship_logs").insert({
    user_id: auth.userId,
    date: validated.data.date,
    title: validated.data.title,
    description: validated.data.description,
    skills_used: validated.data.skillsUsed,
    impact: validated.data.impact,
    plant_unit: validated.data.plantUnit,
    hours: validated.data.hours,
  });

  if (error) return { ok: false, error: "Unable to save apprenticeship log." };
  revalidateApprenticeshipViews();
  return { ok: true };
}

export async function updateApprenticeshipEntryAction(
  id: string,
  input: unknown
): Promise<ApprenticeshipActionResult> {
  const auth = await authorize("update");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid log identifier." };

  const validated = validateServerInput(apprenticeshipLogSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("apprenticeship_logs")
    .update({
      date: validated.data.date,
      title: validated.data.title,
      description: validated.data.description,
      skills_used: validated.data.skillsUsed,
      impact: validated.data.impact,
      plant_unit: validated.data.plantUnit,
      hours: validated.data.hours,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update apprenticeship log." };
  revalidateApprenticeshipViews();
  return { ok: true };
}

export async function deleteApprenticeshipEntryAction(
  id: string
): Promise<ApprenticeshipActionResult> {
  const auth = await authorize("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid log identifier." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("apprenticeship_logs")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete apprenticeship log." };
  revalidateApprenticeshipViews();
  return { ok: true };
}
