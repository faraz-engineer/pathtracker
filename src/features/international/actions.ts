"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { internationalCountrySchema, validateServerInput } from "@/lib/validations/entities";

export interface InternationalActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: InternationalActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`international:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

export async function updateInternationalCountryAction(
  id: string,
  input: unknown
): Promise<InternationalActionResult> {
  const auth = await authorize("update");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid country record identifier." };

  const validated = validateServerInput(internationalCountrySchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("international_readiness")
    .update({
      visa_notes: validated.data.visaNotes,
      language_to_learn: validated.data.languageToLearn,
      relevant_certifications: validated.data.relevantCertifications,
      checklist: validated.data.checklist,
      notes: validated.data.notes,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update country checklist." };
  revalidatePath("/international");
  return { ok: true };
}
