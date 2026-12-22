import { describe, expect, it } from "vitest";
import {
  computeActivityStreak,
  selectTopFocusTasks,
  type PrioritizableMilestone,
  type PrioritizableTask,
} from "@/features/dashboard/prioritization";

describe("Today's Focus Prioritization & Streak", () => {
  const now = new Date("2026-12-22T12:00:00.000Z");

  it("selects the top 3 open tasks using deadline, priority, focus pin, and milestone coupling", () => {
    const milestones: PrioritizableMilestone[] = [
      {
        id: "m-1",
        title: "FFC SAP PM Workflow Brief",
        status: "in_progress",
        due_date: "2026-12-28",
        track: "apprenticeship",
      },
      {
        id: "m-2",
        title: "2028 FYP Proposal",
        status: "planned",
        due_date: "2027-06-01",
        track: "academics",
      },
    ];

    const tasks: PrioritizableTask[] = [
      {
        id: "t-done",
        title: "Completed task should be excluded",
        track: "bs_cs",
        priority: "high",
        status: "done",
        due_date: "2026-12-22",
        is_today_focus: true,
        milestone_id: "m-1",
      },
      {
        id: "t-low",
        title: "Low priority future task",
        track: "international",
        priority: "low",
        status: "todo",
        due_date: "2027-03-01",
        is_today_focus: false,
        milestone_id: "m-2",
      },
      {
        id: "t-overdue",
        title: "Submit FFC DCS alarm summary",
        track: "ffc_plant",
        priority: "high",
        status: "in_progress",
        due_date: "2026-12-21",
        is_today_focus: false,
        milestone_id: "m-1",
      },
      {
        id: "t-pinned",
        title: "Review SQL window functions",
        track: "mto_prep",
        priority: "medium",
        status: "todo",
        due_date: "2026-12-24",
        is_today_focus: true,
        milestone_id: null,
      },
      {
        id: "t-soon",
        title: "Complete graph traversal set",
        track: "bs_cs",
        priority: "high",
        status: "todo",
        due_date: "2026-12-23",
        is_today_focus: false,
        milestone_id: null,
      },
    ];

    const top3 = selectTopFocusTasks(tasks, milestones, now, 3);
    expect(top3).toHaveLength(3);
    expect(top3.map((t) => t.id)).toEqual(["t-overdue", "t-pinned", "t-soon"]);
    expect(top3[0]?.milestoneTitle).toBe("FFC SAP PM Workflow Brief");
  });

  it("computes consecutive activity streak ending today or yesterday", () => {
    expect(
      computeActivityStreak(["2026-12-22", "2026-12-21", "2026-12-20", "2026-12-18"], now)
    ).toBe(3);
    expect(computeActivityStreak(["2026-12-21", "2026-12-20"], now)).toBe(2);
    expect(computeActivityStreak(["2026-12-19"], now)).toBe(0);
    expect(computeActivityStreak([], now)).toBe(0);
  });
});
