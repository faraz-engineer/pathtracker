import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { INITIAL_ROADMAP_SEED } from "@/features/roadmap/seed";
import {
  ROADMAP_PHASES,
  type RoadmapMilestone,
  type RoadmapPhase,
  type RoadmapTask,
} from "@/features/roadmap/types";

function normalizePhase(horizon: string): RoadmapPhase {
  return (ROADMAP_PHASES as readonly string[]).includes(horizon)
    ? (horizon as RoadmapPhase)
    : "Foundation";
}

/**
 * Seeds the user's roadmap once on first visit/login when they have zero milestones.
 * Safe and idempotent under RLS (all rows are inserted with user_id = auth.uid()).
 */
export async function ensureRoadmapSeeded(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const supabase = await createSupabaseServerClient();
  const { count, error: countError } = await supabase
    .from("milestones")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (countError || (count ?? 0) > 0) {
    return;
  }

  const milestoneRows = INITIAL_ROADMAP_SEED.map((m) => ({
    user_id: userId,
    title: m.title,
    description: m.description,
    track: m.track,
    category: m.category,
    horizon: m.horizon,
    status: m.status,
    due_date: m.due_date,
    sort_order: m.sort_order,
  }));

  const { data: insertedMilestones, error: insertError } = await supabase
    .from("milestones")
    .insert(milestoneRows)
    .select("id, title");

  if (insertError || !insertedMilestones) {
    return;
  }

  const idByTitle = new Map(insertedMilestones.map((m) => [m.title, m.id]));
  const taskRows: Array<{
    user_id: string;
    milestone_id: string;
    title: string;
    track: string;
    priority: string;
    status: string;
    due_date: string | null;
    is_today_focus: boolean;
  }> = [];

  for (const seed of INITIAL_ROADMAP_SEED) {
    const milestoneId = idByTitle.get(seed.title);
    if (!milestoneId) continue;

    for (const task of seed.tasks) {
      taskRows.push({
        user_id: userId,
        milestone_id: milestoneId,
        title: task.title,
        track: task.track,
        priority: task.priority,
        status: task.status,
        due_date: task.due_date,
        is_today_focus: task.is_today_focus,
      });
    }
  }

  if (taskRows.length > 0) {
    await supabase.from("tasks").insert(taskRows);
  }
}

/**
 * Loads all milestones with their linked tasks for the authenticated user.
 */
export async function loadRoadmapData(userId: string): Promise<{
  milestones: RoadmapMilestone[];
  isConfigured: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { milestones: [], isConfigured: false };
  }

  await ensureRoadmapSeeded(userId);

  const supabase = await createSupabaseServerClient();
  const [milestonesRes, tasksRes] = await Promise.all([
    supabase
      .from("milestones")
      .select("*")
      .eq("user_id", userId)
      .order("sort_order", { ascending: true })
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true }),
  ]);

  const rawMilestones = milestonesRes.data ?? [];
  const rawTasks = (tasksRes.data ?? []) as RoadmapTask[];

  const tasksByMilestone = new Map<string, RoadmapTask[]>();
  for (const task of rawTasks) {
    if (!task.milestone_id) continue;
    const list = tasksByMilestone.get(task.milestone_id) ?? [];
    list.push(task);
    tasksByMilestone.set(task.milestone_id, list);
  }

  const milestones: RoadmapMilestone[] = rawMilestones.map((m) => ({
    id: m.id,
    user_id: m.user_id,
    title: m.title,
    description: m.description ?? "",
    track: m.track,
    category: m.category,
    horizon: normalizePhase(m.horizon),
    status: m.status,
    due_date: m.due_date,
    sort_order: m.sort_order ?? 0,
    created_at: m.created_at,
    updated_at: m.updated_at,
    tasks: tasksByMilestone.get(m.id) ?? [],
  }));

  return { milestones, isConfigured: true };
}
