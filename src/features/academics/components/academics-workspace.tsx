"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { BookOpen, Calculator, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { pageVariants } from "@/lib/motion";
import { cgpaSemesterSchema } from "@/lib/validations/entities";
import {
  computeRequiredRemainingGpa,
  computeWeightedCgpa,
  type SemesterGpaRow,
} from "@/features/academics/calculations";
import {
  createSemesterAction,
  deleteSemesterAction,
  updateSemesterAction,
} from "@/features/academics/actions";
import { ActivityAreaChart, type ActivityDatum } from "@/components/shared/activity-chart";
import { AnimatedNumber } from "@/components/shared/animated-number";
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
import { toast } from "@/components/ui/toaster";

type SemesterFormValues = z.input<typeof cgpaSemesterSchema>;

interface AcademicsWorkspaceProps {
  initialSemesters: SemesterGpaRow[];
  defaultTargetCgpa: number;
}

export function AcademicsWorkspace({
  initialSemesters,
  defaultTargetCgpa,
}: AcademicsWorkspaceProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState(initialSemesters);
  const [semesters, setSemesters] = React.useState(initialSemesters);
  if (prevInitial !== initialSemesters) {
    setPrevInitial(initialSemesters);
    setSemesters(initialSemesters);
  }

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingSemester, setEditingSemester] = React.useState<SemesterGpaRow | null>(null);

  // Target CGPA Calculator state
  const [targetCgpaInput, setTargetCgpaInput] = React.useState(defaultTargetCgpa.toFixed(2));
  const [remainingSemestersInput, setRemainingSemestersInput] = React.useState("4");
  const [creditsPerSemInput, setCreditsPerSemInput] = React.useState("16");

  const summary = React.useMemo(() => computeWeightedCgpa(semesters), [semesters]);

  const targetPlan = React.useMemo(() => {
    const targetCgpa = Math.min(4, Math.max(0, Number.parseFloat(targetCgpaInput) || 3.5));
    const remainingSemesters = Math.max(0, Number.parseInt(remainingSemestersInput, 10) || 0);
    const creditsPerSemester = Math.max(1, Number.parseFloat(creditsPerSemInput) || 16);

    return computeRequiredRemainingGpa({
      weightedPoints: summary.weightedPoints,
      completedCredits: summary.totalCredits,
      targetCgpa,
      remainingSemesters,
      creditsPerSemester,
    });
  }, [summary, targetCgpaInput, remainingSemestersInput, creditsPerSemInput]);

  const trendData: ActivityDatum[] = React.useMemo(
    () =>
      semesters.map((s) => ({
        label: s.semester_number ? `S${s.semester_number}` : s.semester.slice(0, 8),
        primary: s.gpa,
      })),
    [semesters]
  );

  const handleDelete = async (sem: SemesterGpaRow) => {
    const prev = semesters;
    setSemesters((curr) => curr.filter((s) => s.id !== sem.id));
    const res = await deleteSemesterAction(sem.id);
    if (!res.ok) {
      setSemesters(prev);
      toast.error(res.error ?? "Unable to delete semester.");
      return;
    }
    toast.info(`Removed ${sem.semester}`);
    router.refresh();
  };

  const columns: readonly DataTableColumn<SemesterGpaRow>[] = [
    {
      key: "semester",
      header: "Semester",
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.semester_number && (
            <Badge variant="neutral" className="type-mono-num">
              S{row.semester_number}
            </Badge>
          )}
          <span className="text-foreground font-medium">{row.semester}</span>
        </div>
      ),
    },
    {
      key: "credits",
      header: "Credit Hours",
      align: "right",
      render: (row) => <span className="type-mono-num text-secondary">{row.credit_hours}</span>,
    },
    {
      key: "gpa",
      header: "Semester GPA",
      align: "right",
      render: (row) => (
        <Badge variant={row.gpa >= 3.0 ? "accent" : "warning"} className="type-mono-num">
          {row.gpa.toFixed(2)}
        </Badge>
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
            aria-label={`Edit ${row.semester}`}
            onClick={() => {
              setEditingSemester(row);
              setDrawerOpen(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${row.semester}`}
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
          overline="BS Computer Science"
          title="Academics & CGPA"
          description="Weighted CGPA tracking across semesters, GPA trajectory, and a target CGPA calculator to plan your remaining semesters through December 2028."
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setEditingSemester(null);
                setDrawerOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Semester</span>
            </Button>
          }
        />

        {/* Top 3 Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Weighted CGPA"
            value={summary.cgpa}
            decimals={2}
            serifValue
            delta={summary.cgpa >= 3.0 ? "Above 3.0 cutoff" : "Below 3.0"}
            deltaDirection={summary.cgpa >= 3.0 ? "up" : "down"}
            deltaTone={summary.cgpa >= 3.0 ? "accent" : "warning"}
            icon={GraduationCap}
            footnote="Weighted by semester credit hours"
          />
          <StatCard
            label="Completed Credits"
            value={summary.totalCredits}
            decimals={1}
            icon={BookOpen}
            footnote={`${semesters.length} semesters logged`}
          />
          <StatCard
            label="Required Remaining GPA"
            value={targetPlan.requiredGpa}
            decimals={2}
            delta={
              targetPlan.status === "on_track"
                ? "On Track"
                : targetPlan.status === "achievable"
                  ? "Achievable"
                  : "Exceeds 4.00"
            }
            deltaDirection={targetPlan.achievable ? "up" : "down"}
            deltaTone={
              targetPlan.status === "on_track"
                ? "accent"
                : targetPlan.status === "achievable"
                  ? "warning"
                  : "danger"
            }
            icon={Calculator}
            footnote={`Across ${targetPlan.remainingCredits} remaining credits`}
          />
        </div>

        {/* Target CGPA Calculator + Trend Chart */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-5" padding="default">
            <CardHeader className="p-0 pb-3">
              <span className="type-overline text-accent-text">Planner</span>
              <CardTitle>Target CGPA Calculator</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 p-0">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField id="calc-target" label="Target CGPA">
                  <Input
                    id="calc-target"
                    type="number"
                    min={0}
                    max={4}
                    step="0.05"
                    value={targetCgpaInput}
                    onChange={(e) => setTargetCgpaInput(e.target.value)}
                  />
                </FormField>
                <FormField id="calc-sems" label="Remaining Sems">
                  <Input
                    id="calc-sems"
                    type="number"
                    min={0}
                    max={12}
                    value={remainingSemestersInput}
                    onChange={(e) => setRemainingSemestersInput(e.target.value)}
                  />
                </FormField>
                <FormField id="calc-credits" label="Credits / Sem">
                  <Input
                    id="calc-credits"
                    type="number"
                    min={1}
                    max={25}
                    value={creditsPerSemInput}
                    onChange={(e) => setCreditsPerSemInput(e.target.value)}
                  />
                </FormField>
              </div>

              <div className="bg-subtle border-hairline flex items-center justify-between rounded-lg border p-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-foreground text-xs font-medium">Needed Average GPA</span>
                  <span className="text-muted text-[11px]">
                    {targetPlan.achievable
                      ? "Maintain this GPA in remaining semesters."
                      : "Target exceeds 4.00 max scale — adjust target or add credits."}
                  </span>
                </div>
                <AnimatedNumber
                  value={targetPlan.requiredGpa}
                  decimals={2}
                  className="text-accent-text text-2xl font-semibold"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7" padding="default">
            <CardHeader className="p-0 pb-3">
              <span className="type-overline text-accent-text">Trajectory</span>
              <CardTitle>Semester GPA Trend</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {trendData.length === 0 ? (
                <div className="border-hairline text-muted flex h-44 items-center justify-center rounded-lg border border-dashed text-xs">
                  Add at least one semester to visualize your GPA trend.
                </div>
              ) : (
                <ActivityAreaChart data={trendData} primaryLabel="GPA" unit="GPA" height={175} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Semester Table */}
        {semesters.length === 0 ? (
          <EmptyState
            title="No semesters logged yet"
            description="Add your completed BS Computer Science semesters with GPA and credit hours to compute your weighted CGPA."
            action={
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingSemester(null);
                  setDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add First Semester</span>
              </Button>
            }
          />
        ) : (
          <Card padding="default" spotlight={false}>
            <DataTable data={semesters} columns={columns} getRowKey={(row) => row.id} />
          </Card>
        )}
      </motion.div>

      <SemesterDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        semesterRow={editingSemester}
        nextNumber={semesters.length + 1}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

function SemesterDrawer({
  open,
  onOpenChange,
  semesterRow,
  nextNumber,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semesterRow: SemesterGpaRow | null;
  nextNumber: number;
  onSaved: () => void;
}) {
  const isEditing = semesterRow !== null;
  const form = useForm<SemesterFormValues>({
    resolver: zodResolver(cgpaSemesterSchema),
    defaultValues: {
      semester: semesterRow?.semester ?? `Semester ${nextNumber}`,
      semesterNumber: semesterRow?.semester_number ?? nextNumber,
      gpa: semesterRow?.gpa ?? 3.4,
      creditHours: semesterRow?.credit_hours ?? 16,
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        semester: semesterRow?.semester ?? `Semester ${nextNumber}`,
        semesterNumber: semesterRow?.semester_number ?? nextNumber,
        gpa: semesterRow?.gpa ?? 3.4,
        creditHours: semesterRow?.credit_hours ?? 16,
      });
    }
  }, [open, semesterRow, nextNumber, form]);

  const onSubmit = async (values: SemesterFormValues) => {
    const res = isEditing
      ? await updateSemesterAction(semesterRow.id, values)
      : await createSemesterAction(values);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save semester.");
      return;
    }

    toast.success(isEditing ? "Semester updated" : "Semester added");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Semester" : "Add Semester"}</DrawerTitle>
            <DrawerDescription>
              Enter the semester label, GPA (0.00–4.00), and credit hours.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="sem-label"
              label="Semester Label"
              required
              error={form.formState.errors.semester?.message}
            >
              <Input
                id="sem-label"
                placeholder="e.g. Fall 2026"
                error={Boolean(form.formState.errors.semester)}
                {...form.register("semester")}
              />
            </FormField>

            <FormField
              id="sem-num"
              label="Semester # (1–12)"
              error={form.formState.errors.semesterNumber?.message}
            >
              <Input
                id="sem-num"
                type="number"
                min={1}
                max={12}
                {...form.register("semesterNumber", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="sem-gpa"
              label="Semester GPA"
              required
              error={form.formState.errors.gpa?.message}
            >
              <Input
                id="sem-gpa"
                type="number"
                min={0}
                max={4}
                step="0.01"
                {...form.register("gpa", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="sem-credits"
              label="Credit Hours"
              required
              error={form.formState.errors.creditHours?.message}
            >
              <Input
                id="sem-credits"
                type="number"
                min={0.5}
                max={30}
                step="0.5"
                {...form.register("creditHours", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              {isEditing ? "Save Changes" : "Add Semester"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
