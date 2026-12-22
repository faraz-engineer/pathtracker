"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import {
  apprenticeshipLogSchema,
  jobPostingSchema,
  practiceLogSchema,
  taskSchema,
  validateServerInput,
} from "@/lib/validations/entities";

export interface ActionResponse {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorizeMutation(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; response: ActionResponse }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`action:${scope}:${clientIp}`, API_MUTATION_LIMIT);
  if (!limit.allowed) {
    return {
      ok: false,
      response: { ok: false, error: "Too many requests. Please wait a moment." },
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      ok: false,
      response: { ok: false, error: "Authentication required." },
    };
  }

  return { ok: true, userId: user.id };
}

export async function createTaskAction(input: unknown): Promise<ActionResponse> {
  const auth = await authorizeMutation("create-task");
  if (!auth.ok) return auth.response;

  const validated = validateServerInput(taskSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("tasks").insert({
    user_id: auth.userId,
    milestone_id: validated.data.milestoneId,
    title: validated.data.title,
    track: validated.data.track,
    priority: validated.data.priority,
    status: validated.data.status,
    due_date: validated.data.dueDate,
    is_today_focus: validated.data.isTodayFocus,
  });

  if (error) {
    return { ok: false, error: "Failed to save task." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function toggleTaskStatusAction(input: {
  taskId: string;
  done: boolean;
}): Promise<ActionResponse> {
  const auth = await authorizeMutation("toggle-task");
  if (!auth.ok) return auth.response;

  const parsedId = uuidSchema.safeParse(input.taskId);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid task identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      status: input.done ? "done" : "todo",
      completed_at: input.done ? new Date().toISOString() : null,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Failed to update task." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function createJobPostingAction(input: unknown): Promise<ActionResponse> {
  const auth = await authorizeMutation("create-job");
  if (!auth.ok) return auth.response;

  const validated = validateServerInput(jobPostingSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("job_postings").insert({
    user_id: auth.userId,
    company_id: validated.data.companyId,
    company: validated.data.company,
    title: validated.data.title,
    url: validated.data.url,
    location: validated.data.location,
    country: validated.data.country,
    category: validated.data.category,
    deadline: validated.data.deadline,
    status: validated.data.status,
    notes: validated.data.notes,
  });

  if (error) {
    return { ok: false, error: "Failed to save job posting." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function createPracticeLogAction(input: unknown): Promise<ActionResponse> {
  const auth = await authorizeMutation("create-practice");
  if (!auth.ok) return auth.response;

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

  if (error) {
    return { ok: false, error: "Failed to save practice log." };
  }

  revalidatePath("/");
  return { ok: true };
}

export async function createApprenticeshipLogAction(input: unknown): Promise<ActionResponse> {
  const auth = await authorizeMutation("create-apprenticeship");
  if (!auth.ok) return auth.response;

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

  if (error) {
    return { ok: false, error: "Failed to save apprenticeship note." };
  }

  revalidatePath("/");
  return { ok: true };
}
