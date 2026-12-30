import { describe, expect, it } from "vitest";
import {
  computeRequiredRemainingGpa,
  computeWeightedCgpa,
} from "@/features/academics/calculations";
import { convertLogToCvBullet } from "@/features/apprenticeship/cv-bullet";
import { computePracticeAnalytics, type PracticeLogItem } from "@/features/practice/analytics";

describe("Academics CGPA Calculations", () => {
  it("computes weighted CGPA accurately by credit hours", () => {
    const summary = computeWeightedCgpa([
      { gpa: 3.5, credit_hours: 15 },
      { gpa: 3.8, credit_hours: 18 },
    ]);

    // (3.5*15 + 3.8*18) / 33 = (52.5 + 68.4) / 33 = 120.9 / 33 = 3.6636 -> 3.66
    expect(summary.totalCredits).toBe(33);
    expect(summary.weightedPoints).toBe(120.9);
    expect(summary.cgpa).toBe(3.66);
  });

  it("computes required GPA in remaining semesters and flags unreachable > 4.00 targets", () => {
    const plan = computeRequiredRemainingGpa({
      weightedPoints: 100,
      completedCredits: 32,
      targetCgpa: 3.5,
      remainingSemesters: 2,
      creditsPerSemester: 16,
    });
    // Total target = 3.5 * 64 = 224; needed = (224 - 100) / 32 = 3.875 -> 3.88
    expect(plan.achievable).toBe(true);
    expect(plan.requiredGpa).toBe(3.88);
    expect(plan.status).toBe("achievable");

    const impossible = computeRequiredRemainingGpa({
      weightedPoints: 80,
      completedCredits: 32,
      targetCgpa: 3.8,
      remainingSemesters: 1,
      creditsPerSemester: 16,
    });
    expect(impossible.achievable).toBe(false);
    expect(impossible.status).toBe("unreachable");
  });
});

describe("Apprenticeship Deterministic CV Bullet Formatter", () => {
  it("formats action verb + task + plant unit + impact + skills without external APIs", () => {
    const bullet = convertLogToCvBullet({
      title: "DCS alarm triage mapping",
      description: "Mapped Ammonia DCS alarm logs to SAP PM maintenance work orders",
      skillsUsed: ["SAP PM", "DCS", "SQL"],
      impact: "20% faster shift handover reporting",
      plantUnit: "FFC Ammonia",
    });

    expect(bullet).toContain("Diagnosed");
    expect(bullet).toContain("at FFC Ammonia");
    expect(bullet).toContain("resulting in 20% faster shift handover reporting");
    expect(bullet).toContain("[SAP PM, DCS, SQL]");
  });
});

describe("Practice Log Analytics", () => {
  it("computes streak, weekly minutes, average score, and score trend", () => {
    const now = new Date("2026-12-30T12:00:00.000Z");
    const logs: PracticeLogItem[] = [
      {
        id: "1",
        user_id: "u1",
        type: "mto_aptitude",
        minutes: 45,
        score: 82,
        date: "2026-12-30",
        notes: "",
        created_at: "",
        updated_at: "",
      },
      {
        id: "2",
        user_id: "u1",
        type: "english_ielts",
        minutes: 30,
        score: 78,
        date: "2026-12-29",
        notes: "",
        created_at: "",
        updated_at: "",
      },
      {
        id: "3",
        user_id: "u1",
        type: "interview_mock",
        minutes: 60,
        score: null,
        date: "2026-12-20",
        notes: "",
        created_at: "",
        updated_at: "",
      },
    ];

    const analytics = computePracticeAnalytics(logs, now);
    expect(analytics.streakDays).toBe(2);
    expect(analytics.weeklyMinutes).toBe(75);
    expect(analytics.averageScore).toBe(80);
    expect(analytics.weeklyBars).toHaveLength(7);
    expect(analytics.scoreTrend).toHaveLength(2);
  });
});
