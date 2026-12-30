import { format, subDays } from "date-fns";

export const REMINDER_OFFSETS_DAYS = [7, 3, 1] as const;

export interface GeneratedJobReminder {
  user_id: string;
  job_posting_id: string;
  days_before: (typeof REMINDER_OFFSETS_DAYS)[number];
  title: string;
  remind_at: string;
  status: "pending";
  channel: "both";
  notes: string;
}

/**
 * Generates automatic deadline reminders at 7 days, 3 days, and 1 day
 * before a job posting's closing date (scheduled at 09:00 UTC).
 * Past reminder dates relative to `now` are omitted.
 */
export function buildJobDeadlineReminders(params: {
  userId: string;
  jobPostingId: string;
  company: string;
  title: string;
  deadline: string | null;
  now?: Date;
}): GeneratedJobReminder[] {
  if (!params.deadline) {
    return [];
  }

  const now = params.now ?? new Date();
  const deadlineDate = new Date(`${params.deadline}T09:00:00.000Z`);
  if (Number.isNaN(deadlineDate.getTime())) {
    return [];
  }

  const reminders: GeneratedJobReminder[] = [];

  for (const offset of REMINDER_OFFSETS_DAYS) {
    const remindDate = subDays(deadlineDate, offset);
    if (remindDate.getTime() < now.getTime() - 60 * 60 * 1000) {
      continue;
    }

    const remindIso = `${format(remindDate, "yyyy-MM-dd")}T09:00:00.000Z`;
    const unit = offset === 1 ? "day" : "days";

    reminders.push({
      user_id: params.userId,
      job_posting_id: params.jobPostingId,
      days_before: offset,
      title: `${params.company} — ${params.title} closes in ${offset} ${unit}`,
      remind_at: remindIso,
      status: "pending",
      channel: "both",
      notes: `Deadline: ${params.deadline}`,
    });
  }

  return reminders;
}
