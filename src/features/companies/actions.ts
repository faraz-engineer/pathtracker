"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { companySchema, validateServerInput } from "@/lib/validations/entities";

export interface CompanyActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: CompanyActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`companies:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

export async function createCompanyAction(input: unknown): Promise<CompanyActionResult> {
  const auth = await authorize("create");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(companySchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("companies").insert({
    user_id: auth.userId,
    name: validated.data.name,
    track: validated.data.track,
    country: validated.data.country,
    sector: validated.data.sector,
    eligibility_notes: validated.data.eligibilityNotes,
    cgpa_requirement: validated.data.cgpaRequirement,
    age_limit: validated.data.ageLimit,
    typical_hiring_months: validated.data.typicalHiringMonths,
    hiring_months: validated.data.hiringMonths,
    test_pattern: validated.data.testPattern,
    notes: validated.data.notes,
    careers_page_url: validated.data.careersPageUrl,
    priority: validated.data.priority,
  });

  if (error) return { ok: false, error: "Unable to create company." };
  revalidatePath("/companies");
  return { ok: true };
}

export async function updateCompanyAction(
  id: string,
  input: unknown
): Promise<CompanyActionResult> {
  const auth = await authorize("update");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid company identifier." };

  const validated = validateServerInput(companySchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("companies")
    .update({
      name: validated.data.name,
      track: validated.data.track,
      country: validated.data.country,
      sector: validated.data.sector,
      eligibility_notes: validated.data.eligibilityNotes,
      cgpa_requirement: validated.data.cgpaRequirement,
      age_limit: validated.data.ageLimit,
      typical_hiring_months: validated.data.typicalHiringMonths,
      hiring_months: validated.data.hiringMonths,
      test_pattern: validated.data.testPattern,
      notes: validated.data.notes,
      careers_page_url: validated.data.careersPageUrl,
      priority: validated.data.priority,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update company." };
  revalidatePath("/companies");
  return { ok: true };
}

export async function deleteCompanyAction(id: string): Promise<CompanyActionResult> {
  const auth = await authorize("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid company identifier." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("companies")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete company." };
  revalidatePath("/companies");
  return { ok: true };
}
