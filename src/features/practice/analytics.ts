import { format, subDays } from "date-fns";
import { computeActivityStreak } from "@/features/dashboard/prioritization";
import type { ActivityDatum } from "@/components/shared/activity-chart";

export type PracticeType =
  | "mto_aptitude"
  | "system_design"
  | "english_ielts"
  | "interview_mock"
  | "dsa_coding"
  | "sql_db"
  | "erp_sap";

export interface PracticeLogItem {
  id: string;
  user_id: string;
  type: PracticeType;
  minutes: number;
  score: number | null;
  date: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export const PRACTICE_TYPE_LABEL: Record<PracticeType, string> = {
  mto_aptitude: "Aptitude",
  system_design: "IQ & Logic",
  english_ielts: "English / IELTS",
  interview_mock: "Interview",
  dsa_coding: "DSA & Coding",
  sql_db: "SQL & DB",
  erp_sap: "ERP / SAP",
};

export interface PracticeAnalytics {
  streakDays: number;
  weeklyMinutes: number;
  averageScore: number | null;
  weeklyBars: ActivityDatum[];
  scoreTrend: ActivityDatum[];
}

/**
 * Computes practice streak, 7-day weekly minute totals, average score,
 * and chart datasets for the Practice Log workspace.
 */
export function computePracticeAnalytics(
  logs: readonly PracticeLogItem[],
  now: Date
): PracticeAnalytics {
  const streakDays = computeActivityStreak(
    logs.map((l) => l.date),
    now
  );

  const weeklyBars: ActivityDatum[] = [];
  let weeklyMinutes = 0;

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = subDays(now, offset);
    const dayIso = format(day, "yyyy-MM-dd");
    const dayLabel = format(day, "EEE");
    const mins = logs
      .filter((l) => l.date === dayIso)
      .reduce((sum, l) => sum + Number(l.minutes), 0);
    weeklyMinutes += mins;

    weeklyBars.push({
      label: dayLabel,
      primary: mins,
      highlight: offset === 0 && mins > 0,
    });
  }

  const scored = logs.filter((l) => l.score !== null).sort((a, b) => a.date.localeCompare(b.date));

  const averageScore =
    scored.length === 0
      ? null
      : Math.round(
          (scored.reduce((sum, l) => sum + Number(l.score ?? 0), 0) / scored.length) * 10
        ) / 10;

  const scoreTrend: ActivityDatum[] = scored.slice(-12).map((item) => ({
    label: item.date.slice(5),
    primary: Number(item.score ?? 0),
  }));

  return {
    streakDays,
    weeklyMinutes,
    averageScore,
    weeklyBars,
    scoreTrend,
  };
}
