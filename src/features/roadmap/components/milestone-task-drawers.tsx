"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { milestoneSchema, taskSchema } from "@/lib/validations/entities";
import {
  ROADMAP_PHASES,
  type RoadmapMilestone,
  type RoadmapPhase,
  type RoadmapTask,
} from "@/features/roadmap/types";
import {
  createMilestoneAction,
  createRoadmapTaskAction,
  updateMilestoneAction,
  updateRoadmapTaskAction,
} from "@/features/roadmap/actions";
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

type MilestoneFormValues = z.input<typeof milestoneSchema>;
type TaskFormValues = z.input<typeof taskSchema>;

interface MilestoneDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  milestone: RoadmapMilestone | null;
  defaultPhase: RoadmapPhase;
  nextSortOrder: number;
  onSaved: () => void;
}

export function MilestoneDrawer({
  open,
  onOpenChange,
  milestone,
  defaultPhase,
  nextSortOrder,
  onSaved,
}: MilestoneDrawerProps) {
  const isEditing = milestone !== null;

  const form = useForm<MilestoneFormValues>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: {
      title: milestone?.title ?? "",
      description: milestone?.description ?? "",
      track: milestone?.track ?? "pakistan_mto",
      category: milestone?.category ?? "mto_prep",
      horizon: milestone?.horizon ?? defaultPhase,
      status: milestone?.status ?? "planned",
      dueDate: milestone?.due_date ?? "",
      sortOrder: milestone?.sort_order ?? nextSortOrder,
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        title: milestone?.title ?? "",
        description: milestone?.description ?? "",
        track: milestone?.track ?? "pakistan_mto",
        category: milestone?.category ?? "mto_prep",
        horizon: milestone?.horizon ?? defaultPhase,
        status: milestone?.status ?? "planned",
        dueDate: milestone?.due_date ?? "",
        sortOrder: milestone?.sort_order ?? nextSortOrder,
      });
    }
  }, [open, milestone, defaultPhase, nextSortOrder, form]);

  const onSubmit = async (values: MilestoneFormValues) => {
    const res = isEditing
      ? await updateMilestoneAction(milestone.id, values)
      : await createMilestoneAction(values);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save milestone.");
      return;
    }

    toast.success(isEditing ? "Milestone updated" : "Milestone added to roadmap");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Milestone" : "Add Milestone"}</DrawerTitle>
            <DrawerDescription>
              Organize your 2026–2028 milestones across phases and target tracks.
            </DrawerDescription>
          </DrawerHeader>

          <FormField
            id="ms-title"
            label="Milestone Title"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="ms-title"
              placeholder="e.g. Complete CCNA Enterprise Networking"
              error={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField id="ms-phase" label="Phase" required>
              <Controller
                control={form.control}
                name="horizon"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="ms-phase">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROADMAP_PHASES.map((phase) => (
                        <SelectItem key={phase} value={phase}>
                          {phase}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="ms-status" label="Status" required>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="ms-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Not Started</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Done</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="ms-track" label="Track" required>
              <Controller
                control={form.control}
                name="track"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="ms-track">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pakistan_mto">Pakistan MTO</SelectItem>
                      <SelectItem value="international_graduate">International Grad</SelectItem>
                      <SelectItem value="academics">BS CS Academics</SelectItem>
                      <SelectItem value="apprenticeship">FFC Apprenticeship</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="ms-due"
              label="Target Date"
              error={form.formState.errors.dueDate?.message}
            >
              <Input
                id="ms-due"
                type="date"
                error={Boolean(form.formState.errors.dueDate)}
                {...form.register("dueDate")}
              />
            </FormField>
          </div>

          <FormField
            id="ms-desc"
            label="Description"
            error={form.formState.errors.description?.message}
          >
            <Input
              id="ms-desc"
              placeholder="Key deliverables, certification scope, or MTO relevance..."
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
              {isEditing ? "Save Changes" : "Add Milestone"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

interface RoadmapTaskDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: RoadmapTask | null;
  milestoneId: string | null;
  milestoneTitle?: string;
  onSaved: () => void;
}

export function RoadmapTaskDrawer({
  open,
  onOpenChange,
  task,
  milestoneId,
  milestoneTitle,
  onSaved,
}: RoadmapTaskDrawerProps) {
  const isEditing = task !== null;

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      milestoneId: task?.milestone_id ?? milestoneId,
      title: task?.title ?? "",
      track: task?.track ?? "mto_prep",
      priority: task?.priority ?? "medium",
      status: task?.status ?? "todo",
      dueDate: task?.due_date ?? "",
      isTodayFocus: task?.is_today_focus ?? false,
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        milestoneId: task?.milestone_id ?? milestoneId,
        title: task?.title ?? "",
        track: task?.track ?? "mto_prep",
        priority: task?.priority ?? "medium",
        status: task?.status ?? "todo",
        dueDate: task?.due_date ?? "",
        isTodayFocus: task?.is_today_focus ?? false,
      });
    }
  }, [open, task, milestoneId, form]);

  const onSubmit = async (values: TaskFormValues) => {
    const res = isEditing
      ? await updateRoadmapTaskAction(task.id, values)
      : await createRoadmapTaskAction(values);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save task.");
      return;
    }

    toast.success(isEditing ? "Task updated" : "Task linked to milestone");
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-lg">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Linked Task" : "Add Linked Task"}</DrawerTitle>
            <DrawerDescription>
              {milestoneTitle
                ? `Linked to "${milestoneTitle}".`
                : "Create an actionable task under this milestone."}
            </DrawerDescription>
          </DrawerHeader>

          <FormField
            id="rt-title"
            label="Task Title"
            required
            error={form.formState.errors.title?.message}
          >
            <Input
              id="rt-title"
              placeholder="e.g. Complete subnetting lab & practice quiz"
              error={Boolean(form.formState.errors.title)}
              {...form.register("title")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <FormField id="rt-track" label="Track">
              <Controller
                control={form.control}
                name="track"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="rt-track">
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

            <FormField id="rt-priority" label="Priority">
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value ?? "medium"} onValueChange={field.onChange}>
                    <SelectTrigger id="rt-priority">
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

            <FormField id="rt-due" label="Due Date" error={form.formState.errors.dueDate?.message}>
              <Input
                id="rt-due"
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
              {isEditing ? "Save Task" : "Add Task"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
