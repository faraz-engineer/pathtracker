import { describe, expect, it } from "vitest";
import { INITIAL_ROADMAP_SEED } from "@/features/roadmap/seed";
import { ROADMAP_PHASES } from "@/features/roadmap/types";
import { milestoneSchema, taskSchema, validateServerInput } from "@/lib/validations/entities";

describe("Tailored 2026–2028 Roadmap Seed", () => {
  it("covers all 5 required phases and excludes internships in favor of apprenticeship achievements", () => {
    const phases = new Set(INITIAL_ROADMAP_SEED.map((m) => m.horizon));
    for (const phase of ROADMAP_PHASES) {
      expect(phases.has(phase), `Missing phase ${phase}`).toBe(true);
    }

    const serialized = JSON.stringify(INITIAL_ROADMAP_SEED).toLowerCase();
    expect(serialized).not.toContain("internship");
    expect(serialized).toContain("apprenticeship achievements log");
    expect(serialized).toContain("cgpa");
    expect(serialized).toContain("ccna");
    expect(serialized).toContain("itil");
    expect(serialized).toContain("power bi");
    expect(serialized).toContain("sap");
    expect(serialized).toContain("dcs/scada");
    expect(serialized).toContain("final year project");
    expect(serialized).toContain("mto");
  });

  it("validates every seed milestone and linked task against server Zod schemas", () => {
    for (const milestone of INITIAL_ROADMAP_SEED) {
      const mResult = validateServerInput(milestoneSchema, {
        title: milestone.title,
        description: milestone.description,
        track: milestone.track,
        category: milestone.category,
        horizon: milestone.horizon,
        status: milestone.status,
        dueDate: milestone.due_date,
        sortOrder: milestone.sort_order,
      });
      expect(mResult.ok, `Invalid seed milestone: ${milestone.title}`).toBe(true);

      for (const task of milestone.tasks) {
        const tResult = validateServerInput(taskSchema, {
          title: task.title,
          track: task.track,
          priority: task.priority,
          status: task.status,
          dueDate: task.due_date,
          isTodayFocus: task.is_today_focus,
        });
        expect(tResult.ok, `Invalid seed task: ${task.title}`).toBe(true);
      }
    }
  });
});
