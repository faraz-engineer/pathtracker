"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { practiceLogSchema, validateServerInput } from "@/lib/validations/entities";

export interface PracticeActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: PracticeActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`practice:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

function revalidatePracticeViews() {
  revalidatePath("/practice");
  revalidatePath("/");
}

export async function createPracticeEntryAction(input: unknown): Promise<PracticeActionResult> {
  const auth = await authorize("create");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(practiceLogSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("practice_logs").insert({
    user_id: auth.userId,
    type: validated.data.type,
    minutes: validated.data.minutes,
    score: validated.data.score,
    date: validated.data.date,
    notes: validated.data.notes,
  });

  if (error) return { ok: false, error: "Unable to save practice session." };
  revalidatePracticeViews();
  return { ok: true };
}

export async function updatePracticeEntryAction(
  id: string,
  input: unknown
): Promise<PracticeActionResult> {
  const auth = await authorize("update");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid log identifier." };

  const validated = validateServerInput(practiceLogSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("practice_logs")
    .update({
      type: validated.data.type,
      minutes: validated.data.minutes,
      score: validated.data.score,
      date: validated.data.date,
      notes: validated.data.notes,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update practice session." };
  revalidatePracticeViews();
  return { ok: true };
}

export async function deletePracticeEntryAction(id: string): Promise<PracticeActionResult> {
  const auth = await authorize("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid log identifier." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("practice_logs")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete practice session." };
  revalidatePracticeViews();
  return { ok: true };
}
