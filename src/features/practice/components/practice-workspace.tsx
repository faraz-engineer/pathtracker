"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Code2, Flame, Gauge, Pencil, Plus, Timer, Trash2 } from "lucide-react";
import { pageVariants } from "@/lib/motion";
import { practiceLogSchema } from "@/lib/validations/entities";
import {
  computePracticeAnalytics,
  PRACTICE_TYPE_LABEL,
  type PracticeLogItem,
  type PracticeType,
} from "@/features/practice/analytics";
import {
  createPracticeEntryAction,
  deletePracticeEntryAction,
  updatePracticeEntryAction,
} from "@/features/practice/actions";
import { ActivityAreaChart, ActivityBarChart } from "@/components/shared/activity-chart";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { FormField, Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

type PracticeFormValues = z.input<typeof practiceLogSchema>;

interface PracticeWorkspaceProps {
  initialLogs: PracticeLogItem[];
  serverNowIso: string;
  defaultDateIso: string;
}

export function PracticeWorkspace({
  initialLogs,
  serverNowIso,
  defaultDateIso,
}: PracticeWorkspaceProps) {
  const router = useRouter();
  const nowDate = React.useMemo(() => new Date(serverNowIso), [serverNowIso]);

  const [prevInitial, setPrevInitial] = React.useState(initialLogs);
  const [logs, setLogs] = React.useState(initialLogs);
  if (prevInitial !== initialLogs) {
    setPrevInitial(initialLogs);
    setLogs(initialLogs);
  }

  const [typeFilter, setTypeFilter] = React.useState<"all" | PracticeType>("all");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingLog, setEditingLog] = React.useState<PracticeLogItem | null>(null);

  const analytics = React.useMemo(() => computePracticeAnalytics(logs, nowDate), [logs, nowDate]);

  const filteredLogs = React.useMemo(() => {
    if (typeFilter === "all") return logs;
    return logs.filter((l) => l.type === typeFilter);
  }, [logs, typeFilter]);

  const handleDelete = async (log: PracticeLogItem) => {
    const prev = logs;
    setLogs((curr) => curr.filter((l) => l.id !== log.id));
    const res = await deletePracticeEntryAction(log.id);
    if (!res.ok) {
      setLogs(prev);
      toast.error(res.error ?? "Unable to delete log.");
      return;
    }
    toast.info("Practice session deleted");
    router.refresh();
  };

  const columns: readonly DataTableColumn<PracticeLogItem>[] = [
    {
      key: "date",
      header: "Date",
      render: (row) => <span className="type-mono-num text-muted text-xs">{row.date}</span>,
    },
    {
      key: "type",
      header: "Category",
      render: (row) => <Badge variant="neutral">{PRACTICE_TYPE_LABEL[row.type]}</Badge>,
    },
    {
      key: "notes",
      header: "Notes",
      render: (row) => (
        <span className="text-secondary line-clamp-1 text-xs">{row.notes || "—"}</span>
      ),
    },
    {
      key: "minutes",
      header: "Duration",
      align: "right",
      render: (row) => <span className="type-mono-num text-foreground">{row.minutes}m</span>,
    },
    {
      key: "score",
      header: "Score",
      align: "right",
      render: (row) =>
        row.score !== null ? (
          <Badge variant={row.score >= 75 ? "accent" : "warning"} className="type-mono-num">
            {row.score}%
          </Badge>
        ) : (
          <span className="text-muted text-xs">—</span>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Edit ${PRACTICE_TYPE_LABEL[row.type]} session`}
            onClick={() => {
              setEditingLog(row);
              setDrawerOpen(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${PRACTICE_TYPE_LABEL[row.type]} session`}
            onClick={() => handleDelete(row)}
            className="hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <SectionHeader
          overline="Deliberate Preparation"
          title="Practice Log"
          description="Track aptitude, IQ & logic, English/IELTS, and mock interview practice with streaks, weekly minutes, and score trends."
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setEditingLog(null);
                setDrawerOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Practice</span>
            </Button>
          }
        />

        {/* Top 4 KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Practice Streak"
            value={analytics.streakDays}
            suffix="d"
            icon={Flame}
            delta={analytics.streakDays > 0 ? "Active" : "Start today"}
            deltaTone={analytics.streakDays > 0 ? "accent" : "neutral"}
            footnote="Consecutive days with logged sessions"
          />
          <StatCard
            label="Weekly Total"
            value={analytics.weeklyMinutes}
            suffix="m"
            icon={Timer}
            footnote={`${Math.round((analytics.weeklyMinutes / 60) * 10) / 10} hours in last 7 days`}
          />
          <StatCard
            label="Average Score"
            value={analytics.averageScore ?? 0}
            decimals={analytics.averageScore !== null ? 1 : 0}
            suffix="%"
            icon={Gauge}
            footnote={
              analytics.averageScore !== null ? "Across scored tests" : "Log a scored session"
            }
          />
          <StatCard
            label="Total Sessions"
            value={logs.length}
            icon={Code2}
            footnote="All recorded practice logs"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card padding="default">
            <CardHeader className="p-0 pb-3">
              <span className="type-overline text-accent-text">7-Day Volume</span>
              <CardTitle>Weekly Practice Minutes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ActivityBarChart
                data={analytics.weeklyBars}
                primaryLabel="Minutes"
                unit="m"
                height={180}
              />
            </CardContent>
          </Card>

          <Card padding="default">
            <CardHeader className="p-0 pb-3">
              <span className="type-overline text-accent-text">Accuracy</span>
              <CardTitle>Score Trend</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {analytics.scoreTrend.length === 0 ? (
                <div className="border-hairline text-muted flex h-[180px] items-center justify-center rounded-lg border border-dashed text-xs">
                  Add a score (0–100%) to any practice session to plot your trend.
                </div>
              ) : (
                <ActivityAreaChart
                  data={analytics.scoreTrend}
                  primaryLabel="Score"
                  unit="%"
                  height={180}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Category Filter Tabs */}
        <div className="overflow-x-auto">
          <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as "all" | PracticeType)}>
            <TabsList variant="pill">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="mto_aptitude">Aptitude</TabsTrigger>
              <TabsTrigger value="system_design">IQ &amp; Logic</TabsTrigger>
              <TabsTrigger value="english_ielts">English / IELTS</TabsTrigger>
              <TabsTrigger value="interview_mock">Interview</TabsTrigger>
              <TabsTrigger value="dsa_coding">DSA</TabsTrigger>
              <TabsTrigger value="sql_db">SQL</TabsTrigger>
              <TabsTrigger value="erp_sap">ERP / SAP</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {filteredLogs.length === 0 ? (
          <EmptyState
            title={
              logs.length === 0 ? "No practice sessions logged yet" : "No sessions in this category"
            }
            description="Log timed aptitude drills, IQ tests, English/IELTS prep, or mock interviews to build your streak."
            action={
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingLog(null);
                  setDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log First Session</span>
              </Button>
            }
          />
        ) : (
          <Card padding="default" spotlight={false}>
            <DataTable data={filteredLogs} columns={columns} getRowKey={(row) => row.id} />
          </Card>
        )}
      </motion.div>

      <PracticeDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        log={editingLog}
        defaultDateIso={defaultDateIso}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function PracticeDrawer({
  open,
  onOpenChange,
  log,
  defaultDateIso,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  log: PracticeLogItem | null;
  defaultDateIso: string;
  onSaved: () => void;
}) {
  const isEditing = log !== null;
  const form = useForm<PracticeFormValues>({
    resolver: zodResolver(practiceLogSchema),
    defaultValues: {
      type: log?.type ?? "mto_aptitude",
      minutes: log?.minutes ?? 45,
      score: log?.score ?? null,
      date: log?.date ?? defaultDateIso,
      notes: log?.notes ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        type: log?.type ?? "mto_aptitude",
        minutes: log?.minutes ?? 45,
        score: log?.score ?? null,
        date: log?.date ?? defaultDateIso,
        notes: log?.notes ?? "",
      });
    }
  }, [open, log, defaultDateIso, form]);

  const onSubmit = async (values: PracticeFormValues) => {
    const cleanScore =
      values.score === undefined || values.score === null || Number.isNaN(Number(values.score))
        ? null
        : Number(values.score);

    const payload = { ...values, score: cleanScore };
    const res = isEditing
      ? await updatePracticeEntryAction(log.id, payload)
      : await createPracticeEntryAction(payload);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save practice log.");
      return;
    }

    toast.success(isEditing ? "Session updated" : "Practice session logged");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>
              {isEditing ? "Edit Practice Session" : "Log Practice Session"}
            </DrawerTitle>
            <DrawerDescription>
              Record duration in minutes and an optional percentage score (0–100).
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField id="pl-type" label="Practice Type" required>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="pl-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mto_aptitude">Aptitude</SelectItem>
                      <SelectItem value="system_design">IQ &amp; Logic</SelectItem>
                      <SelectItem value="english_ielts">English / IELTS</SelectItem>
                      <SelectItem value="interview_mock">Interview</SelectItem>
                      <SelectItem value="dsa_coding">DSA &amp; Coding</SelectItem>
                      <SelectItem value="sql_db">SQL &amp; DB</SelectItem>
                      <SelectItem value="erp_sap">ERP / SAP</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="pl-date"
              label="Date"
              required
              error={form.formState.errors.date?.message}
            >
              <Input id="pl-date" type="date" {...form.register("date")} />
            </FormField>

            <FormField
              id="pl-minutes"
              label="Minutes"
              required
              error={form.formState.errors.minutes?.message}
            >
              <Input
                id="pl-minutes"
                type="number"
                min={1}
                max={1440}
                {...form.register("minutes", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="pl-score"
              label="Score % (Optional)"
              error={form.formState.errors.score?.message}
            >
              <Input
                id="pl-score"
                type="number"
                min={0}
                max={100}
                step="0.5"
                placeholder="e.g. 84"
                {...form.register("score", {
                  setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
                })}
              />
            </FormField>
          </div>

          <FormField id="pl-notes" label="Notes" error={form.formState.errors.notes?.message}>
            <Input
              id="pl-notes"
              placeholder="Topics covered, weak areas, or mock feedback..."
              {...form.register("notes")}
            />
          </FormField>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              {isEditing ? "Save Changes" : "Save Session"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
