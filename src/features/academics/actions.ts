"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { cgpaSemesterSchema, validateServerInput } from "@/lib/validations/entities";

export interface AcademicsActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorize(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: AcademicsActionResult }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`academics:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

export async function createSemesterAction(input: unknown): Promise<AcademicsActionResult> {
  const auth = await authorize("create");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(cgpaSemesterSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("cgpa_semesters").insert({
    user_id: auth.userId,
    semester: validated.data.semester,
    semester_number: validated.data.semesterNumber,
    gpa: validated.data.gpa,
    credit_hours: validated.data.creditHours,
  });

  if (error) {
    return {
      ok: false,
      error: error.message.includes("uq_cgpa_semesters")
        ? "That semester already exists."
        : "Unable to save semester.",
    };
  }

  revalidatePath("/academics");
  return { ok: true };
}

export async function updateSemesterAction(
  id: string,
  input: unknown
): Promise<AcademicsActionResult> {
  const auth = await authorize("update");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid semester identifier." };

  const validated = validateServerInput(cgpaSemesterSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("cgpa_semesters")
    .update({
      semester: validated.data.semester,
      semester_number: validated.data.semesterNumber,
      gpa: validated.data.gpa,
      credit_hours: validated.data.creditHours,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to update semester." };
  revalidatePath("/academics");
  return { ok: true };
}

export async function deleteSemesterAction(id: string): Promise<AcademicsActionResult> {
  const auth = await authorize("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Invalid semester identifier." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("cgpa_semesters")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) return { ok: false, error: "Unable to delete semester." };
  revalidatePath("/academics");
  return { ok: true };
}
