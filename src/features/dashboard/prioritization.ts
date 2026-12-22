import { differenceInCalendarDays, format, subDays } from "date-fns";

export interface PrioritizableTask {
  id: string;
  title: string;
  track: string;
  priority: "low" | "medium" | "high";
  status: "todo" | "in_progress" | "done";
  due_date: string | null;
  is_today_focus: boolean;
  milestone_id: string | null;
}

export interface PrioritizableMilestone {
  id: string;
  title: string;
  status: "planned" | "in_progress" | "completed";
  due_date: string | null;
  track: string;
}

export interface PrioritizedFocusTask extends PrioritizableTask {
  score: number;
  reason: string;
  milestoneTitle: string | null;
}

/**
 * Computes the top 3 most important tasks for "Today's Focus" by combining
 * task urgency, priority, explicit focus pinning, and linked roadmap milestone
 * deadlines.
 *
 * Prioritization Logic (descending score):
 * 1. Explicit Pin (+45): Tasks manually flagged `is_today_focus` get a strong boost.
 * 2. Task Priority (+30 high / +15 medium / +5 low): Reflects baseline impact.
 * 3. Active Momentum (+12): Tasks already `in_progress` are favored to finish.
 * 4. Task Deadline Proximity (up to +50): Overdue (+50), due today/tomorrow (+42),
 *    within 3 days (+32), within 7 days (+20), within 14 days (+10).
 * 5. Roadmap Milestone Coupling (up to +25): Tasks linked to an active or
 *    imminent milestone inherit urgency from the milestone's `due_date`.
 * 6. Tie-breakers: Earlier task due date, then alphabetical title.
 */
export function selectTopFocusTasks(
  tasks: readonly PrioritizableTask[],
  milestones: readonly PrioritizableMilestone[],
  now: Date,
  limit = 3
): PrioritizedFocusTask[] {
  const milestoneMap = new Map(milestones.map((m) => [m.id, m]));
  const openTasks = tasks.filter((t) => t.status !== "done");

  const scored = openTasks.map((task): PrioritizedFocusTask => {
    let score = 0;
    const reasons: string[] = [];

    if (task.is_today_focus) {
      score += 45;
      reasons.push("Pinned");
    }

    if (task.priority === "high") {
      score += 30;
      reasons.push("High priority");
    } else if (task.priority === "medium") {
      score += 15;
    } else {
      score += 5;
    }

    if (task.status === "in_progress") {
      score += 12;
      reasons.push("In progress");
    }

    if (task.due_date) {
      const daysLeft = differenceInCalendarDays(new Date(`${task.due_date}T00:00:00Z`), now);
      if (daysLeft < 0) {
        score += 50;
        reasons.push("Overdue");
      } else if (daysLeft <= 1) {
        score += 42;
        reasons.push("Due within 24h");
      } else if (daysLeft <= 3) {
        score += 32;
        reasons.push(`Due in ${daysLeft}d`);
      } else if (daysLeft <= 7) {
        score += 20;
        reasons.push(`Due in ${daysLeft}d`);
      } else if (daysLeft <= 14) {
        score += 10;
      }
    }

    const linkedMilestone = task.milestone_id ? milestoneMap.get(task.milestone_id) : undefined;
    if (linkedMilestone && linkedMilestone.status !== "completed") {
      score += linkedMilestone.status === "in_progress" ? 10 : 5;
      if (linkedMilestone.due_date) {
        const mDays = differenceInCalendarDays(
          new Date(`${linkedMilestone.due_date}T00:00:00Z`),
          now
        );
        if (mDays <= 14) {
          score += 15;
          reasons.push("Milestone deadline");
        }
      }
    }

    return {
      ...task,
      score,
      reason: reasons[0] ?? "Next up",
      milestoneTitle: linkedMilestone?.title ?? null,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.due_date && b.due_date) return a.due_date.localeCompare(b.due_date);
    if (a.due_date) return -1;
    if (b.due_date) return 1;
    return a.title.localeCompare(b.title);
  });

  return scored.slice(0, limit);
}

/**
 * Computes consecutive active study/plant days ending today or yesterday.
 */
export function computeActivityStreak(activeDatesIso: readonly string[], now: Date): number {
  if (activeDatesIso.length === 0) return 0;

  const dateSet = new Set(activeDatesIso);
  const todayStr = format(now, "yyyy-MM-dd");
  const yesterdayStr = format(subDays(now, 1), "yyyy-MM-dd");

  let cursor = dateSet.has(todayStr) ? now : dateSet.has(yesterdayStr) ? subDays(now, 1) : null;
  if (!cursor) return 0;

  let streak = 0;
  while (dateSet.has(format(cursor, "yyyy-MM-dd"))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }

  return streak;
}
