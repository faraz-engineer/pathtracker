import { describe, expect, it } from "vitest";
import { buildJobDeadlineReminders } from "@/features/reminders/deadline-reminders";
import { verifyCronSecret } from "@/features/reminders/telegram";
import { appendStageHistory } from "@/features/applications/types";
import {
  applicationDetailSchema,
  jobPostingSchema,
  telegramSettingsSchema,
  validateServerInput,
} from "@/lib/validations/entities";

describe("Jobs, Applications & Deadline Reminders", () => {
  it("generates automatic 7-day, 3-day, and 1-day reminders before a job deadline", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const reminders = buildJobDeadlineReminders({
      userId: "11111111-1111-4111-8111-111111111111",
      jobPostingId: "22222222-2222-4222-8222-222222222222",
      company: "FFC",
      title: "IT MTO",
      deadline: "2027-01-20",
      now,
    });

    expect(reminders).toHaveLength(3);
    expect(reminders.map((r) => r.days_before)).toEqual([7, 3, 1]);
    expect(reminders.map((r) => r.remind_at)).toEqual([
      "2027-01-13T09:00:00.000Z",
      "2027-01-17T09:00:00.000Z",
      "2027-01-19T09:00:00.000Z",
    ]);
  });

  it("skips past reminder offsets when deadline is less than 7 days away", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const reminders = buildJobDeadlineReminders({
      userId: "11111111-1111-4111-8111-111111111111",
      jobPostingId: "22222222-2222-4222-8222-222222222222",
      company: "PARCO",
      title: "IT Officer",
      deadline: "2027-01-03",
      now,
    });

    expect(reminders.map((r) => r.days_before)).toEqual([3, 1]);
  });

  it("validates Jobs, Applications detail, and Telegram settings with Zod", () => {
    const validJob = validateServerInput(jobPostingSchema, {
      company: "Fatima Fertilizer",
      title: "IT Management Trainee",
      url: "https://careers.fatima-group.com/it-mto",
      country: "Pakistan",
      category: "mto",
      deadline: "2027-02-15",
      status: "open",
    });
    expect(validJob.ok).toBe(true);

    const badJob = validateServerInput(jobPostingSchema, {
      company: "Fatima Fertilizer",
      title: "IT MTO",
      url: "javascript:alert(1)",
      country: "Pakistan",
      category: "mto",
    });
    expect(badJob.ok).toBe(false);

    const validDetail = validateServerInput(applicationDetailSchema, {
      stage: "interview",
      interviewDate: "2027-03-01",
      contactPerson: "HR Lead",
      documentsUsed: ["IT MTO CV v2", "BS CS Transcript"],
      notes: "Panel interview scheduled",
    });
    expect(validDetail.ok).toBe(true);

    const badTelegram = validateServerInput(telegramSettingsSchema, {
      telegramChatId: "not valid chat id!!",
      telegramEnabled: true,
    });
    expect(badTelegram.ok).toBe(false);
  });

  it("appends stage history only when stage changes and verifies Cron secret", () => {
    const h1 = appendStageHistory([], "saved", "2026-12-30T10:00:00Z");
    const h2 = appendStageHistory(h1, "saved", "2026-12-30T11:00:00Z");
    const h3 = appendStageHistory(h2, "applied", "2026-12-30T12:00:00Z");

    expect(h1).toHaveLength(1);
    expect(h2).toHaveLength(1);
    expect(h3).toHaveLength(2);
    expect(h3[1]?.stage).toBe("applied");

    expect(
      verifyCronSecret("Bearer super-secret-cron-token-2028", "super-secret-cron-token-2028")
    ).toBe(true);
    expect(verifyCronSecret("Bearer wrong-token", "super-secret-cron-token-2028")).toBe(false);
    expect(verifyCronSecret(null, "super-secret-cron-token-2028")).toBe(false);
  });
});
