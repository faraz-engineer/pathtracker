export const APPLICATION_STAGES = [
  "saved",
  "applied",
  "test",
  "interview",
  "offer",
  "rejected",
] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export interface StageHistoryEntry {
  stage: ApplicationStage;
  changed_at: string;
  note?: string;
}

export interface ApplicationCardItem {
  id: string;
  user_id: string;
  job_posting_id: string;
  stage: ApplicationStage;
  applied_at: string | null;
  interview_date: string | null;
  test_date: string | null;
  contact_person: string;
  documents_used: string[];
  next_step: string;
  notes: string;
  stage_history: StageHistoryEntry[];
  sort_order: number;
  created_at: string;
  updated_at: string;
  job: {
    company: string;
    title: string;
    country: string;
    deadline: string | null;
    url: string | null;
  };
}

export const APPLICATION_STAGE_META: Record<
  ApplicationStage,
  { label: string; tone: "neutral" | "info" | "warning" | "accent" | "danger" }
> = {
  saved: { label: "Saved", tone: "neutral" },
  applied: { label: "Applied", tone: "info" },
  test: { label: "Test", tone: "warning" },
  interview: { label: "Interview", tone: "accent" },
  offer: { label: "Offer", tone: "accent" },
  rejected: { label: "Rejected", tone: "danger" },
};

/**
 * Appends a new entry to stage_history only when the stage actually changes.
 */
export function appendStageHistory(
  existing: readonly StageHistoryEntry[],
  nextStage: ApplicationStage,
  changedAtIso: string,
  note?: string
): StageHistoryEntry[] {
  const last = existing[existing.length - 1];
  if (last && last.stage === nextStage) {
    return [...existing];
  }
  return [
    ...existing,
    {
      stage: nextStage,
      changed_at: changedAtIso,
      ...(note ? { note } : {}),
    },
  ];
}
