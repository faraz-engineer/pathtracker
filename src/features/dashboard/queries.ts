import { addDays, differenceInCalendarDays, format, subDays } from "date-fns";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  computeActivityStreak,
  selectTopFocusTasks,
  type PrioritizedFocusTask,
} from "@/features/dashboard/prioritization";
import type { ActivityDatum } from "@/components/shared/activity-chart";

export interface UrgentDeadlineItem {
  id: string;
  company: string;
  title: string;
  deadline: string;
  daysLeft: number;
  urgency: "critical" | "soon" | "upcoming";
  category: string;
  url: string | null;
}

export interface DashboardSnapshot {
  fullName: string;
  graduationDate: string;
  daysToGraduation: number;
  nextMilestone: {
    id: string;
    title: string;
    dueDate: string | null;
    daysLeft: number | null;
    track: string;
  } | null;
  focusTasks: PrioritizedFocusTask[];
  upcomingDeadlines: UrgentDeadlineItem[];
  progress: {
    roadmapPct: number;
    roadmapDone: number;
    roadmapTotal: number;
    certificationsPct: number;
    certificationsDone: number;
    certificationsTotal: number;
    skillsPct: number;
    skillsTotal: number;
  };
  streakDays: number;
  weeklyPracticeMinutes: number;
  weeklyApprenticeshipHours: number;
  weeklyActivity: ActivityDatum[];
  isNewUser: boolean;
  onboarding: {
    hasMilestone: boolean;
    hasJob: boolean;
    hasTask: boolean;
    hasActivityLog: boolean;
  };
}

/**
 * Loads all Today dashboard metrics from Supabase for the authenticated user.
 * RLS enforces user_id = auth.uid() and queries additionally filter by userId.
 */
export async function loadDashboardSnapshot(userId: string, now: Date): Promise<DashboardSnapshot> {
  const todayStr = format(now, "yyyy-MM-dd");
  const windowEndStr = format(addDays(now, 14), "yyyy-MM-dd");

  if (!isSupabaseConfigured()) {
    return buildEmptySnapshot(now);
  }

  const supabase = await createSupabaseServerClient();

  const [
    profileRes,
    milestonesRes,
    tasksRes,
    jobsRes,
    skillsRes,
    certsRes,
    practiceRes,
    apprenticeshipRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, graduation_date")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("milestones")
      .select("id, title, status, due_date, track")
      .eq("user_id", userId)
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase
      .from("tasks")
      .select("id, title, track, priority, status, due_date, is_today_focus, milestone_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("job_postings")
      .select("id, company, title, deadline, category, status, url")
      .eq("user_id", userId)
      .in("status", ["watching", "open"])
      .gte("deadline", todayStr)
      .lte("deadline", windowEndStr)
      .order("deadline", { ascending: true }),
    supabase.from("skills").select("id, progress").eq("user_id", userId),
    supabase.from("certifications").select("id, status").eq("user_id", userId),
    supabase
      .from("practice_logs")
      .select("id, minutes, date")
      .eq("user_id", userId)
      .gte("date", format(subDays(now, 60), "yyyy-MM-dd"))
      .order("date", { ascending: false }),
    supabase
      .from("apprenticeship_logs")
      .select("id, hours, date")
      .eq("user_id", userId)
      .gte("date", format(subDays(now, 60), "yyyy-MM-dd"))
      .order("date", { ascending: false }),
  ]);

  const profile = profileRes.data;
  const milestones = milestonesRes.data ?? [];
  const tasks = tasksRes.data ?? [];
  const jobs = jobsRes.data ?? [];
  const skills = skillsRes.data ?? [];
  const certs = certsRes.data ?? [];
  const practiceLogs = practiceRes.data ?? [];
  const apprenticeshipLogs = apprenticeshipRes.data ?? [];

  const graduationDate = profile?.graduation_date ?? "2028-12-20";
  const daysToGraduation = Math.max(
    0,
    differenceInCalendarDays(new Date(`${graduationDate}T00:00:00Z`), now)
  );

  const nextOpenMilestone =
    milestones.find((m) => m.status !== "completed" && m.due_date !== null) ??
    milestones.find((m) => m.status !== "completed") ??
    null;

  const nextMilestone = nextOpenMilestone
    ? {
        id: nextOpenMilestone.id,
        title: nextOpenMilestone.title,
        dueDate: nextOpenMilestone.due_date,
        daysLeft: nextOpenMilestone.due_date
          ? differenceInCalendarDays(new Date(`${nextOpenMilestone.due_date}T00:00:00Z`), now)
          : null,
        track: nextOpenMilestone.track,
      }
    : null;

  const focusTasks = selectTopFocusTasks(tasks, milestones, now, 3);

  const upcomingDeadlines: UrgentDeadlineItem[] = jobs
    .filter((j) => Boolean(j.deadline))
    .map((job) => {
      const deadline = job.deadline as string;
      const daysLeft = differenceInCalendarDays(new Date(`${deadline}T00:00:00Z`), now);
      const urgency: UrgentDeadlineItem["urgency"] =
        daysLeft <= 3 ? "critical" : daysLeft <= 7 ? "soon" : "upcoming";
      return {
        id: job.id,
        company: job.company,
        title: job.title,
        deadline,
        daysLeft,
        urgency,
        category: job.category,
        url: job.url ?? null,
      };
    });

  const roadmapTotal = milestones.length;
  const roadmapDone = milestones.filter((m) => m.status === "completed").length;
  const roadmapPct = roadmapTotal === 0 ? 0 : Math.round((roadmapDone / roadmapTotal) * 100);

  const certificationsTotal = certs.length;
  const certificationsDone = certs.filter((c) => c.status === "completed").length;
  const certificationsPct =
    certificationsTotal === 0 ? 0 : Math.round((certificationsDone / certificationsTotal) * 100);

  const skillsTotal = skills.length;
  const skillsPct =
    skillsTotal === 0
      ? 0
      : Math.round(skills.reduce((sum, s) => sum + Number(s.progress ?? 0), 0) / skillsTotal);

  const activeDates = [
    ...practiceLogs.map((p) => p.date),
    ...apprenticeshipLogs.map((a) => a.date),
  ];
  const streakDays = computeActivityStreak(activeDates, now);

  // Build 7-day rolling activity chart (Practice hours vs FFC Plant hours)
  const weeklyActivity: ActivityDatum[] = [];
  let weeklyPracticeMinutes = 0;
  let weeklyApprenticeshipHours = 0;

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = subDays(now, offset);
    const dayIso = format(day, "yyyy-MM-dd");
    const dayLabel = format(day, "EEE");

    const dayPracticeMins = practiceLogs
      .filter((p) => p.date === dayIso)
      .reduce((acc, row) => acc + Number(row.minutes ?? 0), 0);

    const dayPlantHrs = apprenticeshipLogs
      .filter((a) => a.date === dayIso)
      .reduce((acc, row) => acc + Number(row.hours ?? 0), 0);

    weeklyPracticeMinutes += dayPracticeMins;
    weeklyApprenticeshipHours += dayPlantHrs;

    weeklyActivity.push({
      label: dayLabel,
      primary: Math.round((dayPracticeMins / 60) * 10) / 10,
      secondary: Math.round(dayPlantHrs * 10) / 10,
      highlight: offset === 0,
    });
  }

  const hasMilestone = milestones.length > 0;
  const hasJob = jobs.length > 0;
  const hasTask = tasks.length > 0;
  const hasActivityLog = practiceLogs.length > 0 || apprenticeshipLogs.length > 0;

  return {
    fullName: profile?.full_name ?? "Faraz",
    graduationDate,
    daysToGraduation,
    nextMilestone,
    focusTasks,
    upcomingDeadlines,
    progress: {
      roadmapPct,
      roadmapDone,
      roadmapTotal,
      certificationsPct,
      certificationsDone,
      certificationsTotal,
      skillsPct,
      skillsTotal,
    },
    streakDays,
    weeklyPracticeMinutes,
    weeklyApprenticeshipHours: Math.round(weeklyApprenticeshipHours * 10) / 10,
    weeklyActivity,
    isNewUser: !hasMilestone && !hasJob && !hasTask && !hasActivityLog,
    onboarding: {
      hasMilestone,
      hasJob,
      hasTask,
      hasActivityLog,
    },
  };
}

function buildEmptySnapshot(now: Date): DashboardSnapshot {
  const daysToGraduation = Math.max(
    0,
    differenceInCalendarDays(new Date("2028-12-20T00:00:00Z"), now)
  );
  const weeklyActivity: ActivityDatum[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = subDays(now, offset);
    weeklyActivity.push({
      label: format(day, "EEE"),
      primary: 0,
      secondary: 0,
      highlight: offset === 0,
    });
  }

  return {
    fullName: "Faraz",
    graduationDate: "2028-12-20",
    daysToGraduation,
    nextMilestone: null,
    focusTasks: [],
    upcomingDeadlines: [],
    progress: {
      roadmapPct: 0,
      roadmapDone: 0,
      roadmapTotal: 0,
      certificationsPct: 0,
      certificationsDone: 0,
      certificationsTotal: 0,
      skillsPct: 0,
      skillsTotal: 0,
    },
    streakDays: 0,
    weeklyPracticeMinutes: 0,
    weeklyApprenticeshipHours: 0,
    weeklyActivity,
    isNewUser: true,
    onboarding: {
      hasMilestone: false,
      hasJob: false,
      hasTask: false,
      hasActivityLog: false,
    },
  };
}
