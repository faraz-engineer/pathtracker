"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Briefcase,
  CalendarClock,
  Check,
  Code2,
  Factory,
  Flame,
  Flag,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  listItemLayoutTransition,
  pageVariants,
  staggerContainerVariants,
  staggerItemVariants,
} from "@/lib/motion";
import type { DashboardSnapshot } from "@/features/dashboard/queries";
import { toggleTaskStatusAction } from "@/features/dashboard/actions";
import { QuickActionDrawers } from "@/features/dashboard/components/quick-action-drawers";
import type { QuickActionKind } from "@/components/shared/navigation-config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress";
import { ActivityAreaChart } from "@/components/shared/activity-chart";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { EmptyState } from "@/components/shared/empty-state";
import { toast } from "@/components/ui/toaster";

interface HomeTodayViewProps {
  snapshot: DashboardSnapshot;
  serverNowIso: string;
}

/**
 * PathTracker "Today" Home Dashboard powered by live Supabase data.
 */
export function HomeTodayView({ snapshot, serverNowIso }: HomeTodayViewProps) {
  const router = useRouter();
  const [activeDrawer, setActiveDrawer] = React.useState<QuickActionKind | null>(null);
  const [pendingTaskId, setPendingTaskId] = React.useState<string | null>(null);

  const nowDate = React.useMemo(() => new Date(serverNowIso), [serverNowIso]);
  const formattedDate = format(nowDate, "EEEE, MMM d, yyyy");
  const defaultDateIso = format(nowDate, "yyyy-MM-dd");
  const hour = nowDate.getUTCHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  React.useEffect(() => {
    const onQuickAction = (event: Event) => {
      const detail = (event as CustomEvent<{ kind?: QuickActionKind }>).detail;
      if (detail?.kind) {
        setActiveDrawer(detail.kind);
      }
    };
    window.addEventListener("pathtracker:quick-action", onQuickAction);
    return () => window.removeEventListener("pathtracker:quick-action", onQuickAction);
  }, []);

  const handleToggleTask = async (taskId: string, currentlyDone: boolean) => {
    setPendingTaskId(taskId);
    const res = await toggleTaskStatusAction({ taskId, done: !currentlyDone });
    setPendingTaskId(null);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to update task.");
      return;
    }

    toast.success(!currentlyDone ? "Task completed" : "Task reopened");
    router.refresh();
  };

  const firstName = snapshot.fullName.split(" ")[0] ?? "Faraz";

  return (
    <>
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="relative mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="pt-hero-glow absolute inset-x-0 top-0 h-72" aria-hidden="true" />

        {/* Hero: Greeting + Date + Graduation & Next Milestone Countdowns */}
        <section className="relative z-10 flex flex-col justify-between gap-6 border-b pb-6 lg:flex-row lg:items-end">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent" dot>
                Today
              </Badge>
              <span className="type-mono-num text-muted text-xs">{formattedDate}</span>
            </div>

            <h1 className="type-display text-foreground">
              {greeting}, <span className="italic">{firstName}</span>.
            </h1>

            <p className="type-body text-secondary max-w-xl">
              BS Computer Science (2028) &amp; FFC chemical plant apprenticeship command center for
              Pakistan IT MTO and international graduate tracks.
            </p>

            {/* Quick Actions Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" variant="primary" onClick={() => setActiveDrawer("task")}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Task</span>
              </Button>
              <Button type="button" variant="secondary" onClick={() => setActiveDrawer("job")}>
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Job</span>
              </Button>
              <Button type="button" variant="outline" onClick={() => setActiveDrawer("practice")}>
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log Practice</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setActiveDrawer("apprenticeship")}
              >
                <Factory className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log Apprenticeship</span>
              </Button>
            </div>
          </div>

          {/* Dual Countdown Cards */}
          <div className="grid w-full shrink-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[480px]">
            <Card variant="elevated" padding="default">
              <div className="flex items-center justify-between gap-2">
                <span className="type-overline text-muted">Graduation</span>
                <Badge variant="accent">Dec 2028</Badge>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <AnimatedNumber
                  value={snapshot.daysToGraduation}
                  font="serif"
                  className="type-hero-num text-foreground"
                />
                <span className="text-muted text-xs">days</span>
              </div>
              <p className="type-caption text-muted mt-2">Target: {snapshot.graduationDate}</p>
            </Card>

            <Card variant="default" padding="default">
              <div className="flex items-center justify-between gap-2">
                <span className="type-overline text-muted">Next Milestone</span>
                <Flag className="text-accent h-3.5 w-3.5" aria-hidden="true" />
              </div>
              {snapshot.nextMilestone ? (
                <>
                  <div className="mt-2.5 flex items-baseline gap-2">
                    {snapshot.nextMilestone.daysLeft !== null ? (
                      <>
                        <AnimatedNumber
                          value={Math.max(0, snapshot.nextMilestone.daysLeft)}
                          font="serif"
                          className="type-hero-num text-foreground"
                        />
                        <span className="text-muted text-xs">days</span>
                      </>
                    ) : (
                      <span className="type-h2 text-foreground">Active</span>
                    )}
                  </div>
                  <p className="type-caption text-secondary mt-2 truncate">
                    {snapshot.nextMilestone.title}
                  </p>
                </>
              ) : (
                <div className="mt-3 flex flex-col gap-2">
                  <p className="text-muted text-xs">No upcoming milestone yet.</p>
                  <Link
                    href="/roadmap"
                    className="text-accent-text inline-flex items-center gap-1 text-xs font-medium hover:underline"
                  >
                    <span>Plan Roadmap</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </Card>
          </div>
        </section>

        {/* New User Onboarding Checklist */}
        {snapshot.isNewUser && (
          <Card variant="accent" spotlight={false} padding="default">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex flex-col gap-1">
                <span className="type-overline text-accent-soft-fg">Welcome to PathTracker</span>
                <h2 className="type-h3 text-foreground">
                  Quick Onboarding Checklist (4 steps to activate your dashboard)
                </h2>
                <p className="type-body-sm text-secondary">
                  Add your first task, target job, or FFC/practice log to populate live readiness
                  rings and streaks.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" onClick={() => setActiveDrawer("task")}>
                  1. Add First Task
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setActiveDrawer("job")}>
                  2. Add Target Job
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveDrawer("apprenticeship")}
                >
                  3. Log FFC Note
                </Button>
                <Button size="sm" variant="outline" onClick={() => setActiveDrawer("practice")}>
                  4. Log Practice
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Bento Grid Row 1: Today's Focus (5) + Upcoming Deadlines (7) */}
        <motion.section
          variants={staggerContainerVariants}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 gap-4 lg:grid-cols-12"
        >
          {/* Today's Focus: Top 3 Computed Tasks */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-5">
            <Card className="h-full">
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <span className="type-overline text-accent-text">Prioritized Top 3</span>
                  <CardTitle className="mt-1">Today&apos;s Focus</CardTitle>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveDrawer("task")}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>New</span>
                </Button>
              </CardHeader>

              <CardContent>
                {snapshot.focusTasks.length === 0 ? (
                  <EmptyState
                    size="compact"
                    title="No open focus tasks"
                    description="Create a task or pin a milestone action to surface your top 3 priorities here."
                    action={
                      <Button size="sm" variant="primary" onClick={() => setActiveDrawer("task")}>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Task</span>
                      </Button>
                    }
                  />
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    <AnimatePresence initial={false}>
                      {snapshot.focusTasks.map((task) => {
                        const isDone = task.status === "done";
                        const isBusy = pendingTaskId === task.id;
                        return (
                          <motion.li
                            key={task.id}
                            layout
                            transition={listItemLayoutTransition}
                            className="py-3 first:pt-1 last:pb-0"
                          >
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleTask(task.id, isDone)}
                              className="group flex w-full cursor-pointer items-start gap-3 text-left disabled:opacity-60"
                            >
                              <span
                                className={cn(
                                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                                  isDone
                                    ? "bg-accent border-accent text-accent-fg"
                                    : "border-border-strong bg-surface group-hover:border-accent"
                                )}
                              >
                                {isDone && <Check className="h-3 w-3 stroke-[2.5]" />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-foreground text-[13px] leading-snug font-medium">
                                  {task.title}
                                </p>
                                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                  <Badge
                                    variant={
                                      task.priority === "high"
                                        ? "danger"
                                        : task.priority === "medium"
                                          ? "warning"
                                          : "neutral"
                                    }
                                  >
                                    {task.reason}
                                  </Badge>
                                  {task.due_date && (
                                    <span className="type-mono-num text-muted text-[11px]">
                                      Due {task.due_date}
                                    </span>
                                  )}
                                  {task.milestoneTitle && (
                                    <span className="text-muted truncate text-[11px]">
                                      · {task.milestoneTitle}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Upcoming Deadlines (Next 14 Days) */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-7">
            <Card className="h-full">
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <span className="type-overline text-accent-text">Next 14 Days</span>
                  <CardTitle className="mt-1">Upcoming Job Deadlines</CardTitle>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveDrawer("job")}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Job</span>
                </Button>
              </CardHeader>

              <CardContent>
                {snapshot.upcomingDeadlines.length === 0 ? (
                  <EmptyState
                    size="compact"
                    title="No jobs closing in the next 14 days"
                    description="Add an MTO or international graduate posting with a deadline to monitor urgency."
                    action={
                      <Button size="sm" variant="secondary" onClick={() => setActiveDrawer("job")}>
                        <Briefcase className="h-3.5 w-3.5" />
                        <span>Add Job Posting</span>
                      </Button>
                    }
                  />
                ) : (
                  <ul className="divide-y divide-[var(--border-hairline)]">
                    {snapshot.upcomingDeadlines.map((job) => {
                      const badgeVariant =
                        job.urgency === "critical"
                          ? "danger"
                          : job.urgency === "soon"
                            ? "warning"
                            : "info";

                      return (
                        <li
                          key={job.id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-foreground truncate text-[13px] font-medium">
                              {job.company} — {job.title}
                            </p>
                            <div className="text-muted mt-1 flex items-center gap-2 text-xs">
                              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="type-mono-num">{job.deadline}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <Badge variant={badgeVariant} dot>
                              {job.daysLeft === 0 ? "Closes today" : `${job.daysLeft}d left`}
                            </Badge>
                            {job.url && (
                              <a
                                href={job.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open ${job.company} posting`}
                                className="text-muted hover:text-foreground rounded-[6px] p-1 transition-colors"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </motion.section>

        {/* Bento Grid Row 2: Progress Rings (5) + Streak & Weekly Activity Chart (7) */}
        <motion.section
          variants={staggerContainerVariants}
          initial="initial"
          animate="animate"
          className="grid grid-cols-1 gap-4 lg:grid-cols-12"
        >
          {/* Progress Overview Rings */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-5">
            <Card className="h-full">
              <CardHeader>
                <span className="type-overline text-accent-text">Readiness Rings</span>
                <CardTitle className="mt-1">Progress Overview</CardTitle>
              </CardHeader>

              <CardContent className="flex flex-col justify-between gap-6">
                <div className="grid grid-cols-3 gap-3 pt-2">
                  <ProgressRing
                    value={snapshot.progress.roadmapPct}
                    size={84}
                    strokeWidth={6}
                    label="Roadmap"
                    sublabel={`${snapshot.progress.roadmapDone}/${snapshot.progress.roadmapTotal}`}
                    tone="accent"
                  />
                  <ProgressRing
                    value={snapshot.progress.certificationsPct}
                    size={84}
                    strokeWidth={6}
                    label="Certs"
                    sublabel={`${snapshot.progress.certificationsDone}/${snapshot.progress.certificationsTotal}`}
                    tone="info"
                  />
                  <ProgressRing
                    value={snapshot.progress.skillsPct}
                    size={84}
                    strokeWidth={6}
                    label="Skills"
                    sublabel={`${snapshot.progress.skillsTotal} tracked`}
                    tone="accent"
                  />
                </div>

                <div className="border-hairline flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 text-xs">
                  <Link
                    href="/roadmap"
                    className="text-secondary hover:text-foreground inline-flex items-center gap-1"
                  >
                    <span>Roadmap</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <Link
                    href="/skills"
                    className="text-secondary hover:text-foreground inline-flex items-center gap-1"
                  >
                    <span>Skills &amp; Certs</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Study Streak & Weekly Activity Chart */}
          <motion.div variants={staggerItemVariants} className="lg:col-span-7">
            <Card className="h-full">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
                <div>
                  <span className="type-overline text-accent-text">7-Day Cadence</span>
                  <CardTitle className="mt-1">Study Streak &amp; Weekly Activity</CardTitle>
                </div>

                <div className="bg-subtle border-hairline flex items-center gap-2 rounded-md border px-2.5 py-1">
                  <Flame className="text-warning h-3.5 w-3.5" aria-hidden="true" />
                  <AnimatedNumber
                    value={snapshot.streakDays}
                    suffix="d streak"
                    className="text-foreground text-xs font-medium"
                  />
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="text-secondary flex items-center gap-1.5">
                    <span className="bg-accent h-2 w-2 rounded-full" aria-hidden="true" />
                    <span>
                      Practice ({Math.round((snapshot.weeklyPracticeMinutes / 60) * 10) / 10}h)
                    </span>
                  </span>
                  <span className="text-muted flex items-center gap-1.5">
                    <span className="bg-muted h-2 w-2 rounded-full" aria-hidden="true" />
                    <span>FFC Plant ({snapshot.weeklyApprenticeshipHours}h)</span>
                  </span>
                </div>

                <ActivityAreaChart
                  data={snapshot.weeklyActivity}
                  primaryLabel="Practice"
                  secondaryLabel="FFC Plant"
                  height={200}
                />
              </CardContent>
            </Card>
          </motion.div>
        </motion.section>
      </motion.div>

      <QuickActionDrawers
        activeDrawer={activeDrawer}
        onOpenChange={setActiveDrawer}
        defaultDateIso={defaultDateIso}
      />
    </>
  );
}
