"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { jobPostingSchema, validateServerInput } from "@/lib/validations/entities";
import { buildJobDeadlineReminders } from "@/features/reminders/deadline-reminders";

export interface JobsActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

async function authorizeJobsMutation(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: JobsActionResult<never> }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`jobs:${scope}:${clientIp}`, API_MUTATION_LIMIT);
  if (!limit.allowed) {
    return {
      ok: false,
      result: { ok: false, error: "Too many requests. Please wait a moment." },
    };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      ok: false,
      result: { ok: false, error: "Authentication required." },
    };
  }

  return { ok: true, userId: user.id };
}

async function syncJobReminders(params: {
  userId: string;
  jobPostingId: string;
  company: string;
  title: string;
  deadline: string | null;
}) {
  const supabase = await createSupabaseServerClient();

  await supabase
    .from("reminders")
    .delete()
    .eq("user_id", params.userId)
    .eq("job_posting_id", params.jobPostingId)
    .eq("status", "pending");

  const reminders = buildJobDeadlineReminders({
    userId: params.userId,
    jobPostingId: params.jobPostingId,
    company: params.company,
    title: params.title,
    deadline: params.deadline,
  });

  if (reminders.length > 0) {
    await supabase.from("reminders").upsert(reminders, {
      onConflict: "user_id,job_posting_id,days_before",
    });
  }
}

function revalidateJobViews() {
  revalidatePath("/jobs");
  revalidatePath("/applications");
  revalidatePath("/");
}

export async function createJobAction(input: unknown): Promise<JobsActionResult<{ id: string }>> {
  const auth = await authorizeJobsMutation("create");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(jobPostingSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("job_postings")
    .insert({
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
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "Unable to create job posting." };
  }

  await syncJobReminders({
    userId: auth.userId,
    jobPostingId: data.id,
    company: validated.data.company,
    title: validated.data.title,
    deadline: validated.data.deadline,
  });

  revalidateJobViews();
  return { ok: true, data: { id: data.id } };
}

export async function updateJobAction(id: string, input: unknown): Promise<JobsActionResult> {
  const auth = await authorizeJobsMutation("update");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid job identifier." };
  }

  const validated = validateServerInput(jobPostingSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("job_postings")
    .update({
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
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to update job posting." };
  }

  await syncJobReminders({
    userId: auth.userId,
    jobPostingId: parsedId.data,
    company: validated.data.company,
    title: validated.data.title,
    deadline: validated.data.deadline,
  });

  revalidateJobViews();
  return { ok: true };
}

export async function deleteJobAction(id: string): Promise<JobsActionResult> {
  const auth = await authorizeJobsMutation("delete");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid job identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("job_postings")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to delete job posting." };
  }

  revalidateJobViews();
  return { ok: true };
}

export async function saveJobAsApplicationAction(
  jobPostingId: string
): Promise<JobsActionResult<{ applicationId: string }>> {
  const auth = await authorizeJobsMutation("save-application");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(jobPostingId);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid job identifier." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from("applications")
    .select("id")
    .eq("user_id", auth.userId)
    .eq("job_posting_id", parsedId.data)
    .maybeSingle();

  if (existing) {
    return { ok: true, data: { applicationId: existing.id } };
  }

  const { data: job } = await supabase
    .from("job_postings")
    .select("id, company, title")
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId)
    .maybeSingle();

  if (!job) {
    return { ok: false, error: "Job posting not found." };
  }

  const nowIso = new Date().toISOString();
  const { data: created, error } = await supabase
    .from("applications")
    .insert({
      user_id: auth.userId,
      job_posting_id: job.id,
      stage: "saved",
      stage_history: [
        {
          stage: "saved",
          changed_at: nowIso,
          note: `Saved ${job.company} — ${job.title} to Applications`,
        },
      ],
      sort_order: 0,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false, error: "Unable to save job as application." };
  }

  revalidateJobViews();
  return { ok: true, data: { applicationId: created.id } };
}
