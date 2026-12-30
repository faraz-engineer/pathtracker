"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { API_MUTATION_LIMIT, extractClientIp, globalRateLimiter } from "@/lib/security/rate-limit";
import { uuidSchema } from "@/lib/validations/common";
import { milestoneSchema, taskSchema, validateServerInput } from "@/lib/validations/entities";
import { ROADMAP_PHASES } from "@/features/roadmap/types";

export interface RoadmapActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const reorderMilestonesSchema = z.object({
  items: z
    .array(
      z.object({
        id: uuidSchema,
        sortOrder: z.coerce.number().int().min(0).max(100000),
        horizon: z.enum(ROADMAP_PHASES).optional(),
      })
    )
    .min(1)
    .max(200),
});

const milestoneStatusSchema = z.object({
  id: uuidSchema,
  status: z.enum(["planned", "in_progress", "completed"]),
});

const taskStatusSchema = z.object({
  id: uuidSchema,
  status: z.enum(["todo", "in_progress", "done"]),
});

async function authorizeRoadmapMutation(
  scope: string
): Promise<{ ok: true; userId: string } | { ok: false; result: RoadmapActionResult<never> }> {
  const headerStore = await headers();
  const clientIp = extractClientIp(headerStore);
  const limit = globalRateLimiter.check(`roadmap:${scope}:${clientIp}`, API_MUTATION_LIMIT);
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

function revalidateRoadmapViews() {
  revalidatePath("/roadmap");
  revalidatePath("/");
}

export async function createMilestoneAction(
  input: unknown
): Promise<RoadmapActionResult<{ id: string }>> {
  const auth = await authorizeRoadmapMutation("create-milestone");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(milestoneSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("milestones")
    .insert({
      user_id: auth.userId,
      title: validated.data.title,
      description: validated.data.description,
      track: validated.data.track,
      category: validated.data.category,
      horizon: validated.data.horizon,
      status: validated.data.status,
      due_date: validated.data.dueDate,
      sort_order: validated.data.sortOrder,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "Unable to create milestone." };
  }

  revalidateRoadmapViews();
  return { ok: true, data: { id: data.id } };
}

export async function updateMilestoneAction(
  id: string,
  input: unknown
): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("update-milestone");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid milestone identifier." };
  }

  const validated = validateServerInput(milestoneSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("milestones")
    .update({
      title: validated.data.title,
      description: validated.data.description,
      track: validated.data.track,
      category: validated.data.category,
      horizon: validated.data.horizon,
      status: validated.data.status,
      due_date: validated.data.dueDate,
      sort_order: validated.data.sortOrder,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to update milestone." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}

export async function setMilestoneStatusAction(input: unknown): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("status-milestone");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(milestoneStatusSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("milestones")
    .update({ status: validated.data.status })
    .eq("id", validated.data.id)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to update milestone status." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}

export async function deleteMilestoneAction(id: string): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("delete-milestone");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid milestone identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("milestones")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to delete milestone." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}

export async function reorderMilestonesAction(input: unknown): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("reorder-milestones");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(reorderMilestonesSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const supabase = await createSupabaseServerClient();

  const updates = validated.data.items.map((item) => {
    const patch: { sort_order: number; horizon?: string } = { sort_order: item.sortOrder };
    if (item.horizon) {
      patch.horizon = item.horizon;
    }
    return supabase.from("milestones").update(patch).eq("id", item.id).eq("user_id", auth.userId);
  });

  const results = await Promise.all(updates);
  if (results.some((r) => r.error)) {
    return { ok: false, error: "Unable to persist milestone order." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}

export async function createRoadmapTaskAction(
  input: unknown
): Promise<RoadmapActionResult<{ id: string }>> {
  const auth = await authorizeRoadmapMutation("create-task");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(taskSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: auth.userId,
      milestone_id: validated.data.milestoneId,
      title: validated.data.title,
      track: validated.data.track,
      priority: validated.data.priority,
      status: validated.data.status,
      due_date: validated.data.dueDate,
      is_today_focus: validated.data.isTodayFocus,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: "Unable to create task." };
  }

  revalidateRoadmapViews();
  return { ok: true, data: { id: data.id } };
}

export async function updateRoadmapTaskAction(
  id: string,
  input: unknown
): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("update-task");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid task identifier." };
  }

  const validated = validateServerInput(taskSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error, fieldErrors: validated.fieldErrors };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      milestone_id: validated.data.milestoneId,
      title: validated.data.title,
      track: validated.data.track,
      priority: validated.data.priority,
      status: validated.data.status,
      due_date: validated.data.dueDate,
      is_today_focus: validated.data.isTodayFocus,
      completed_at: validated.data.status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to update task." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}

export async function setRoadmapTaskStatusAction(input: unknown): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("status-task");
  if (!auth.ok) return auth.result;

  const validated = validateServerInput(taskStatusSchema, input);
  if (!validated.ok) {
    return { ok: false, error: validated.error };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      status: validated.data.status,
      completed_at: validated.data.status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", validated.data.id)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to update task status." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}

export async function deleteRoadmapTaskAction(id: string): Promise<RoadmapActionResult> {
  const auth = await authorizeRoadmapMutation("delete-task");
  if (!auth.ok) return auth.result;

  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return { ok: false, error: "Invalid task identifier." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.userId);

  if (error) {
    return { ok: false, error: "Unable to delete task." };
  }

  revalidateRoadmapViews();
  return { ok: true };
}
