"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  createApprenticeshipLogAction,
  createJobPostingAction,
  createPracticeLogAction,
  createTaskAction,
} from "@/features/dashboard/actions";
import {
  apprenticeshipLogSchema,
  jobPostingSchema,
  practiceLogSchema,
  taskSchema,
} from "@/lib/validations/entities";
import type { QuickActionKind } from "@/components/shared/navigation-config";
import { Button } from "@/components/ui/button";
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
import { toast } from "@/components/ui/toaster";

interface QuickActionDrawersProps {
  activeDrawer: QuickActionKind | null;
  onOpenChange: (kind: QuickActionKind | null) => void;
  defaultDateIso: string;
}

type JobFormValues = z.input<typeof jobPostingSchema>;
type TaskFormValues = z.input<typeof taskSchema>;
type PracticeFormValues = z.input<typeof practiceLogSchema>;
type ApprenticeshipFormValues = z.input<typeof apprenticeshipLogSchema>;

/**
 * Vaul drawers for all 4 Today quick actions (Add Job, Add Task, Log Practice,
 * Log Apprenticeship Note), validated client-side and server-side with Zod.
 */
export function QuickActionDrawers({
  activeDrawer,
  onOpenChange,
  defaultDateIso,
}: QuickActionDrawersProps) {
  const router = useRouter();

  const close = () => onOpenChange(null);

  return (
    <>
      <AddJobDrawer
        open={activeDrawer === "job"}
        onOpenChange={(open) => !open && close()}
        onSuccess={() => {
          close();
          router.refresh();
        }}
      />
      <AddTaskDrawer
        open={activeDrawer === "task"}
        onOpenChange={(open) => !open && close()}
        defaultDateIso={defaultDateIso}
        onSuccess={() => {
          close();
          router.refresh();
        }}
      />
      <LogPracticeDrawer
        open={activeDrawer === "practice"}
        onOpenChange={(open) => !open && close()}
        defaultDateIso={defaultDateIso}
        onSuccess={() => {
          close();
          router.refresh();
        }}
      />
      <LogApprenticeshipDrawer
        open={activeDrawer === "apprenticeship"}
        onOpenChange={(open) => !open && close()}
        defaultDateIso={defaultDateIso}
        onSuccess={() => {
          close();
          router.refresh();
        }}
      />
    </>
  );
}

interface SubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  defaultDateIso?: string;
}

function AddJobDrawer({ open, onOpenChange, onSuccess }: SubDrawerProps) {
  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobPostingSchema),
    defaultValues: {
      company: "",
      title: "",
      url: "",
      location: "",
      country: "Pakistan",
      category: "pakistan_mto",
      deadline: "",
      status: "open",
      notes: "",
    },
  });

  const onSubmit = async (values: JobFormValues) => {
    const res = await createJobPostingAction(values);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to add job posting.");
      return;
    }
    toast.success("Job posting added to tracker");
    form.reset();
    onSuccess();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>Add Job Posting</DrawerTitle>
            <DrawerDescription>
              Track an IT MTO opening or international graduate role with its application deadline.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="job-company"
              label="Company"
              required
              error={form.formState.errors.company?.message}
            >
              <Input
                id="job-company"
                placeholder="e.g. Fauji Fertilizer Company"
                error={Boolean(form.formState.errors.company)}
                {...form.register("company")}
              />
            </FormField>

            <FormField
              id="job-title"
              label="Role Title"
              required
              error={form.formState.errors.title?.message}
            >
              <Input
                id="job-title"
                placeholder="e.g. Management Trainee Officer (IT)"
                error={Boolean(form.formState.errors.title)}
                {...form.register("title")}
              />
            </FormField>

            <FormField
              id="job-category"
              label="Category"
              required
              error={form.formState.errors.category?.message}
            >
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="job-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pakistan_mto">Pakistan IT MTO</SelectItem>
                      <SelectItem value="international_graduate">International Graduate</SelectItem>
                      <SelectItem value="internship">Industrial Internship</SelectItem>
                      <SelectItem value="graduate_scheme">Graduate Scheme</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="job-country"
              label="Country"
              required
              error={form.formState.errors.country?.message}
            >
              <Input
                id="job-country"
                placeholder="Pakistan"
                error={Boolean(form.formState.errors.country)}
                {...form.register("country")}
              />
            </FormField>

            <FormField
              id="job-deadline"
              label="Application Deadline"
              error={form.formState.errors.deadline?.message}
            >
              <Input
                id="job-deadline"
                type="date"
                error={Boolean(form.formState.errors.deadline)}
                {...form.register("deadline")}
              />
            </FormField>

            <FormField id="job-url" label="Posting URL" error={form.formState.errors.url?.message}>
              <Input
                id="job-url"
                type="url"
                placeholder="https://careers.ffc.com.pk/..."
                error={Boolean(form.formState.errors.url)}
                {...form.register("url")}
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
              Save Job Posting
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function AddTaskDrawer({ open, onOpenChange, onSuccess, defaultDateIso }: SubDrawerProps) {
  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      track: "mto_prep",
      priority: "high",
      status: "todo",
      dueDate: defaultDateIso ?? "",
      isTodayFocus: true,
    },
  });

  const onSubmit = async (values: TaskFormValues) => {
    const res = await createTaskAction(values);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to create task.");
      return;
    }
    toast.success("Task added");
    form.reset({
      title: "",
      track: "mto_prep",
      priority: "high",
      status: "todo",
      dueDate: defaultDateIso ?? "",
      isTodayFocus: true,
    });
    onSuccess();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>Add Task</DrawerTitle>
            <DrawerDescription>
              Add a milestone task; high-priority and due-soon tasks automatically surface in
              Today&apos;s Focus.
            </DrawerDescription>
          </DrawerHeader>

          <FormField
            id="task-title"
            label="Task Title"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="task-title"
              placeholder="e.g. Complete 3 SQL window function drills"
              error={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField id="task-track" label="Track">
              <Controller
                control={form.control}
                name="track"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="task-track">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mto_prep">MTO Prep</SelectItem>
                      <SelectItem value="bs_cs">BS CS</SelectItem>
                      <SelectItem value="ffc_plant">FFC Plant</SelectItem>
                      <SelectItem value="international">International</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="task-priority" label="Priority">
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value ?? "medium"} onValueChange={field.onChange}>
                    <SelectTrigger id="task-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="task-due"
              label="Due Date"
              error={form.formState.errors.dueDate?.message}
            >
              <Input
                id="task-due"
                type="date"
                error={Boolean(form.formState.errors.dueDate)}
                {...form.register("dueDate")}
              />
            </FormField>
          </div>

          <label className="text-secondary flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              className="accent-emerald-500"
              {...form.register("isTodayFocus")}
            />
            <span>Pin to Today&apos;s Focus</span>
          </label>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              Save Task
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function LogPracticeDrawer({ open, onOpenChange, onSuccess, defaultDateIso }: SubDrawerProps) {
  const form = useForm<PracticeFormValues>({
    resolver: zodResolver(practiceLogSchema),
    defaultValues: {
      type: "dsa_coding",
      minutes: 45,
      score: null,
      date: defaultDateIso ?? "",
      notes: "",
    },
  });

  const onSubmit = async (values: PracticeFormValues) => {
    const res = await createPracticeLogAction(values);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to log practice session.");
      return;
    }
    toast.success("Practice session logged");
    form.reset({
      type: "dsa_coding",
      minutes: 45,
      score: null,
      date: defaultDateIso ?? "",
      notes: "",
    });
    onSuccess();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>Log Practice Session</DrawerTitle>
            <DrawerDescription>
              Record DSA, MTO aptitude, SQL, ERP/SAP, or IELTS preparation to extend your streak.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField id="practice-type" label="Focus Area" required>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="practice-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dsa_coding">DSA &amp; Coding</SelectItem>
                      <SelectItem value="mto_aptitude">MTO Aptitude</SelectItem>
                      <SelectItem value="sql_db">SQL &amp; Databases</SelectItem>
                      <SelectItem value="erp_sap">ERP / SAP</SelectItem>
                      <SelectItem value="system_design">System Design</SelectItem>
                      <SelectItem value="interview_mock">Mock Interview</SelectItem>
                      <SelectItem value="english_ielts">English / IELTS</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="practice-minutes"
              label="Minutes"
              required
              error={form.formState.errors.minutes?.message}
            >
              <Input
                id="practice-minutes"
                type="number"
                min={1}
                max={1440}
                error={Boolean(form.formState.errors.minutes)}
                {...form.register("minutes", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="practice-date"
              label="Date"
              required
              error={form.formState.errors.date?.message}
            >
              <Input
                id="practice-date"
                type="date"
                error={Boolean(form.formState.errors.date)}
                {...form.register("date")}
              />
            </FormField>
          </div>

          <FormField
            id="practice-notes"
            label="Session Notes"
            error={form.formState.errors.notes?.message}
          >
            <Input
              id="practice-notes"
              placeholder="e.g. Solved 2 dynamic programming problems + reviewed numerical ratios"
              error={Boolean(form.formState.errors.notes)}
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
              Save Practice Log
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

function LogApprenticeshipDrawer({
  open,
  onOpenChange,
  onSuccess,
  defaultDateIso,
}: SubDrawerProps) {
  const form = useForm<ApprenticeshipFormValues>({
    resolver: zodResolver(apprenticeshipLogSchema),
    defaultValues: {
      date: defaultDateIso ?? "",
      title: "",
      description: "",
      plantUnit: "FFC Ammonia / Utilities",
      hours: 8,
      skillsUsed: [],
      impact: "",
    },
  });

  const onSubmit = async (values: ApprenticeshipFormValues) => {
    const res = await createApprenticeshipLogAction(values);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to save apprenticeship note.");
      return;
    }
    toast.success("FFC apprenticeship note saved");
    form.reset({
      date: defaultDateIso ?? "",
      title: "",
      description: "",
      plantUnit: "FFC Ammonia / Utilities",
      hours: 8,
      skillsUsed: [],
      impact: "",
    });
    onSuccess();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>Log Apprenticeship Note</DrawerTitle>
            <DrawerDescription>
              Capture FFC plant observations, OT/SCADA workflows, or SAP PM tickets for MTO
              interviews.
            </DrawerDescription>
          </DrawerHeader>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField
              id="app-date"
              label="Shift Date"
              required
              error={form.formState.errors.date?.message}
            >
              <Input
                id="app-date"
                type="date"
                error={Boolean(form.formState.errors.date)}
                {...form.register("date")}
              />
            </FormField>

            <FormField
              id="app-unit"
              label="Plant Unit"
              required
              error={form.formState.errors.plantUnit?.message}
            >
              <Input
                id="app-unit"
                placeholder="e.g. Ammonia DCS"
                error={Boolean(form.formState.errors.plantUnit)}
                {...form.register("plantUnit")}
              />
            </FormField>

            <FormField
              id="app-hours"
              label="Hours"
              required
              error={form.formState.errors.hours?.message}
            >
              <Input
                id="app-hours"
                type="number"
                step="0.5"
                min={0.5}
                max={24}
                error={Boolean(form.formState.errors.hours)}
                {...form.register("hours", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            id="app-title"
            label="Observation Title"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="app-title"
              placeholder="e.g. Mapped DCS alarm escalation to SAP PM work order"
              error={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
          </FormField>

          <FormField
            id="app-desc"
            label="What Happened & IT/OT Context"
            required
            error={form.formState.errors.description?.message}
          >
            <Input
              id="app-desc"
              placeholder="Describe the system, workflow, or engineering takeaway..."
              error={Boolean(form.formState.errors.description)}
              {...form.register("description")}
            />
          </FormField>

          <DrawerFooter>
            <DrawerClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
              Save Apprenticeship Note
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
