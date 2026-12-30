"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { motion } from "framer-motion";
import { CalendarRange, Flag, List, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { pageVariants } from "@/lib/motion";
import {
  PHASE_META,
  ROADMAP_PHASES,
  type MilestoneStatus,
  type RoadmapMilestone,
  type RoadmapPhase,
  type RoadmapTask,
} from "@/features/roadmap/types";
import {
  deleteMilestoneAction,
  deleteRoadmapTaskAction,
  reorderMilestonesAction,
  setMilestoneStatusAction,
  setRoadmapTaskStatusAction,
} from "@/features/roadmap/actions";
import { MilestoneCard } from "@/features/roadmap/components/milestone-card";
import {
  MilestoneDrawer,
  RoadmapTaskDrawer,
} from "@/features/roadmap/components/milestone-task-drawers";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress, ProgressRing } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

interface RoadmapWorkspaceProps {
  initialMilestones: RoadmapMilestone[];
}

const NEXT_STATUS: Record<MilestoneStatus, MilestoneStatus> = {
  planned: "in_progress",
  in_progress: "completed",
  completed: "planned",
};

/**
 * Interactive 2026–2028 Roadmap workspace with Timeline & List views,
 * phase grouping, animated progress, drag-and-drop reordering, and full CRUD.
 */
export function RoadmapWorkspace({ initialMilestones }: RoadmapWorkspaceProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState<RoadmapMilestone[]>(initialMilestones);
  const [milestones, setMilestones] = React.useState<RoadmapMilestone[]>(initialMilestones);

  if (prevInitial !== initialMilestones) {
    setPrevInitial(initialMilestones);
    setMilestones(initialMilestones);
  }

  const [viewMode, setViewMode] = React.useState<"timeline" | "list">("timeline");
  const [statusFilter, setStatusFilter] = React.useState<"all" | MilestoneStatus>("all");

  const [milestoneDrawerOpen, setMilestoneDrawerOpen] = React.useState(false);
  const [editingMilestone, setEditingMilestone] = React.useState<RoadmapMilestone | null>(null);
  const [defaultPhase, setDefaultPhase] = React.useState<RoadmapPhase>("Foundation");

  const [taskDrawerOpen, setTaskDrawerOpen] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<RoadmapTask | null>(null);
  const [taskTargetMilestone, setTaskTargetMilestone] = React.useState<RoadmapMilestone | null>(
    null
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const totalCount = milestones.length;
  const completedCount = milestones.filter((m) => m.status === "completed").length;
  const inProgressCount = milestones.filter((m) => m.status === "in_progress").length;
  const overallPct = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const filteredMilestones = React.useMemo(() => {
    if (statusFilter === "all") return milestones;
    return milestones.filter((m) => m.status === statusFilter);
  }, [milestones, statusFilter]);

  const openCreateMilestone = (phase: RoadmapPhase = "Foundation") => {
    setEditingMilestone(null);
    setDefaultPhase(phase);
    setMilestoneDrawerOpen(true);
  };

  const openEditMilestone = (milestone: RoadmapMilestone) => {
    setEditingMilestone(milestone);
    setDefaultPhase(milestone.horizon);
    setMilestoneDrawerOpen(true);
  };

  const openCreateTask = (milestone: RoadmapMilestone) => {
    setEditingTask(null);
    setTaskTargetMilestone(milestone);
    setTaskDrawerOpen(true);
  };

  const openEditTask = (task: RoadmapTask, milestone: RoadmapMilestone) => {
    setEditingTask(task);
    setTaskTargetMilestone(milestone);
    setTaskDrawerOpen(true);
  };

  const handleCycleStatus = async (milestone: RoadmapMilestone) => {
    const nextStatus = NEXT_STATUS[milestone.status];
    setMilestones((prev) =>
      prev.map((m) => (m.id === milestone.id ? { ...m, status: nextStatus } : m))
    );

    const res = await setMilestoneStatusAction({ id: milestone.id, status: nextStatus });
    if (!res.ok) {
      setMilestones((prev) =>
        prev.map((m) => (m.id === milestone.id ? { ...m, status: milestone.status } : m))
      );
      toast.error(res.error ?? "Unable to update status.");
      return;
    }

    toast.success(
      nextStatus === "completed"
        ? `Completed "${milestone.title}"`
        : `Marked "${milestone.title}" as ${nextStatus === "in_progress" ? "In Progress" : "Not Started"}`
    );
    router.refresh();
  };

  const handleDeleteMilestone = async (milestone: RoadmapMilestone) => {
    const snapshot = milestones;
    setMilestones((prev) => prev.filter((m) => m.id !== milestone.id));

    const res = await deleteMilestoneAction(milestone.id);
    if (!res.ok) {
      setMilestones(snapshot);
      toast.error(res.error ?? "Unable to delete milestone.");
      return;
    }

    toast.info(`Deleted "${milestone.title}"`);
    router.refresh();
  };

  const handleToggleTask = async (task: RoadmapTask) => {
    const nextStatus = task.status === "done" ? "todo" : "done";
    setMilestones((prev) =>
      prev.map((m) =>
        m.id !== task.milestone_id
          ? m
          : {
              ...m,
              tasks: m.tasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)),
            }
      )
    );

    const res = await setRoadmapTaskStatusAction({ id: task.id, status: nextStatus });
    if (!res.ok) {
      router.refresh();
      toast.error(res.error ?? "Unable to update task.");
      return;
    }

    toast.success(nextStatus === "done" ? "Task completed" : "Task reopened");
    router.refresh();
  };

  const handleDeleteTask = async (task: RoadmapTask) => {
    setMilestones((prev) =>
      prev.map((m) =>
        m.id !== task.milestone_id ? m : { ...m, tasks: m.tasks.filter((t) => t.id !== task.id) }
      )
    );

    const res = await deleteRoadmapTaskAction(task.id);
    if (!res.ok) {
      router.refresh();
      toast.error(res.error ?? "Unable to delete task.");
      return;
    }

    toast.info("Task deleted");
    router.refresh();
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeIndex = milestones.findIndex((m) => m.id === activeId);
    if (activeIndex === -1) return;

    const activeItem = milestones[activeIndex]!;
    let nextPhase: RoadmapPhase = activeItem.horizon;
    let reordered = [...milestones];

    if ((ROADMAP_PHASES as readonly string[]).includes(overId)) {
      nextPhase = overId as RoadmapPhase;
      reordered[activeIndex] = { ...activeItem, horizon: nextPhase };
    } else {
      const overIndex = milestones.findIndex((m) => m.id === overId);
      if (overIndex === -1) return;
      nextPhase = milestones[overIndex]!.horizon;
      reordered = arrayMove(milestones, activeIndex, overIndex).map((item) =>
        item.id === activeId ? { ...item, horizon: nextPhase } : item
      );
    }

    const withSortOrder = reordered.map((item, idx) => ({
      ...item,
      sort_order: (idx + 1) * 10,
    }));

    setMilestones(withSortOrder);

    const res = await reorderMilestonesAction({
      items: withSortOrder.map((item) => ({
        id: item.id,
        sortOrder: item.sort_order,
        horizon: item.horizon,
      })),
    });

    if (!res.ok) {
      setMilestones(milestones);
      toast.error(res.error ?? "Unable to save new order.");
      return;
    }

    if (nextPhase !== activeItem.horizon) {
      toast.success(`Moved to ${nextPhase}`);
    }
    router.refresh();
  };

  const nextSortOrder =
    milestones.length === 0 ? 10 : Math.max(...milestones.map((m) => m.sort_order)) + 10;

  return (
    <>
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <SectionHeader
          overline="Today → December 2028"
          title="Career & Degree Roadmap"
          description="Five-phase execution plan bridging your BS Computer Science and FFC chemical plant apprenticeship to Industrial IT MTO & international graduate roles."
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => openCreateMilestone("Foundation")}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Milestone</span>
            </Button>
          }
        />

        {/* Animated Progress Summary Card */}
        <Card variant="elevated" padding="default">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-center gap-5">
              <ProgressRing
                value={overallPct}
                size={84}
                strokeWidth={6}
                tone="accent"
                sublabel={`${completedCount}/${totalCount}`}
              />
              <div className="flex flex-col gap-1">
                <span className="type-overline text-accent-text">Overall Roadmap Completion</span>
                <div className="flex items-baseline gap-2">
                  <AnimatedNumber
                    value={completedCount}
                    className="text-foreground text-2xl font-semibold"
                  />
                  <span className="text-muted text-sm">of {totalCount} milestones done</span>
                </div>
                <p className="type-caption text-muted">
                  {inProgressCount} currently in progress · Drag cards to reorder or move phases
                </p>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-5">
              {ROADMAP_PHASES.map((phase) => {
                const phaseItems = milestones.filter((m) => m.horizon === phase);
                const phaseDone = phaseItems.filter((m) => m.status === "completed").length;
                const phasePct =
                  phaseItems.length === 0 ? 0 : Math.round((phaseDone / phaseItems.length) * 100);
                return (
                  <div
                    key={phase}
                    className="bg-subtle/70 border-hairline flex flex-col gap-2 rounded-md border p-2.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-foreground truncate text-[11px] font-medium">
                        {phase}
                      </span>
                      <span className="type-mono-num text-muted text-[10px]">
                        {phaseDone}/{phaseItems.length}
                      </span>
                    </div>
                    <Progress value={phasePct} size="sm" tone="accent" />
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Controls Bar: Timeline/List Toggle + Status Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "timeline" | "list")}>
            <TabsList variant="pill">
              <TabsTrigger value="timeline">
                <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Timeline</span>
              </TabsTrigger>
              <TabsTrigger value="list">
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>List</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <Tabs
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as "all" | MilestoneStatus)}
          >
            <TabsList variant="pill">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="planned">Not Started</TabsTrigger>
              <TabsTrigger value="in_progress">In Progress</TabsTrigger>
              <TabsTrigger value="completed">Done</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Main Drag-and-Drop Content */}
        {milestones.length === 0 ? (
          <EmptyState
            title="No milestones on your roadmap"
            description="Add your first milestone to start tracking progress toward December 2028."
            action={
              <Button
                type="button"
                variant="primary"
                onClick={() => openCreateMilestone("Foundation")}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Milestone</span>
              </Button>
            }
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            {viewMode === "timeline" ? (
              <div className="relative flex flex-col gap-6 pl-4 sm:pl-6">
                <div
                  aria-hidden="true"
                  className="bg-hairline absolute top-2 bottom-2 left-1.5 w-px sm:left-2.5"
                />

                {ROADMAP_PHASES.map((phase) => {
                  const phaseItems = filteredMilestones.filter((m) => m.horizon === phase);
                  return (
                    <PhaseTimelineSection
                      key={phase}
                      phase={phase}
                      items={phaseItems}
                      onAddMilestone={() => openCreateMilestone(phase)}
                      onCycleStatus={handleCycleStatus}
                      onEditMilestone={openEditMilestone}
                      onDeleteMilestone={handleDeleteMilestone}
                      onAddTask={openCreateTask}
                      onEditTask={openEditTask}
                      onToggleTask={handleToggleTask}
                      onDeleteTask={handleDeleteTask}
                    />
                  );
                })}
              </div>
            ) : (
              <SortableContext
                items={filteredMilestones.map((m) => m.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-2.5">
                  {filteredMilestones.length === 0 ? (
                    <EmptyState
                      size="compact"
                      title="No milestones match this status"
                      description="Switch status filters above or add a new milestone."
                    />
                  ) : (
                    filteredMilestones.map((milestone) => (
                      <MilestoneCard
                        key={milestone.id}
                        milestone={milestone}
                        compact
                        onCycleStatus={handleCycleStatus}
                        onEditMilestone={openEditMilestone}
                        onDeleteMilestone={handleDeleteMilestone}
                        onAddTask={openCreateTask}
                        onEditTask={openEditTask}
                        onToggleTask={handleToggleTask}
                        onDeleteTask={handleDeleteTask}
                      />
                    ))
                  )}
                </div>
              </SortableContext>
            )}
          </DndContext>
        )}
      </motion.div>

      <MilestoneDrawer
        open={milestoneDrawerOpen}
        onOpenChange={setMilestoneDrawerOpen}
        milestone={editingMilestone}
        defaultPhase={defaultPhase}
        nextSortOrder={nextSortOrder}
        onSaved={() => router.refresh()}
      />

      <RoadmapTaskDrawer
        open={taskDrawerOpen}
        onOpenChange={setTaskDrawerOpen}
        task={editingTask}
        milestoneId={taskTargetMilestone?.id ?? null}
        milestoneTitle={taskTargetMilestone?.title}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

interface PhaseTimelineSectionProps {
  phase: RoadmapPhase;
  items: RoadmapMilestone[];
  onAddMilestone: () => void;
  onCycleStatus: (milestone: RoadmapMilestone) => void;
  onEditMilestone: (milestone: RoadmapMilestone) => void;
  onDeleteMilestone: (milestone: RoadmapMilestone) => void;
  onAddTask: (milestone: RoadmapMilestone) => void;
  onEditTask: (task: RoadmapTask, milestone: RoadmapMilestone) => void;
  onToggleTask: (task: RoadmapTask) => void;
  onDeleteTask: (task: RoadmapTask) => void;
}

function PhaseTimelineSection({
  phase,
  items,
  onAddMilestone,
  onCycleStatus,
  onEditMilestone,
  onDeleteMilestone,
  onAddTask,
  onEditTask,
  onToggleTask,
  onDeleteTask,
}: PhaseTimelineSectionProps) {
  const { setNodeRef, isOver } = useDroppable({ id: phase });
  const meta = PHASE_META[phase];
  const doneCount = items.filter((m) => m.status === "completed").length;

  return (
    <section
      ref={setNodeRef}
      aria-label={`${phase} phase`}
      className={cn(
        "relative flex flex-col gap-3 rounded-xl border border-transparent p-2 transition-colors",
        isOver && "border-accent-border bg-accent-soft/25"
      )}
    >
      {/* Timeline Node Dot */}
      <span
        aria-hidden="true"
        className={cn(
          "border-canvas absolute top-4 -left-[15px] h-3 w-3 rounded-full border-2 sm:-left-[21px]",
          doneCount === items.length && items.length > 0 ? "bg-accent" : "bg-border-strong"
        )}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-h3 text-foreground flex items-center gap-1.5">
              <Flag className="text-accent h-3.5 w-3.5" aria-hidden="true" />
              <span>{phase}</span>
            </h2>
            <Badge variant={meta.badgeTone} className="type-mono-num">
              {meta.window}
            </Badge>
            <span className="type-mono-num text-muted text-xs">
              {doneCount}/{items.length} done
            </span>
          </div>
          <p className="type-caption text-muted">{meta.subtitle}</p>
        </div>

        <Button type="button" variant="ghost" size="sm" onClick={onAddMilestone}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </Button>
      </div>

      <SortableContext items={items.map((m) => m.id)} strategy={verticalListSortingStrategy}>
        {items.length === 0 ? (
          <div className="border-hairline text-muted rounded-lg border border-dashed px-4 py-4 text-xs">
            No milestones in {phase} for the current filter. Drag a milestone here or click Add.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {items.map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                onCycleStatus={onCycleStatus}
                onEditMilestone={onEditMilestone}
                onDeleteMilestone={onDeleteMilestone}
                onAddTask={onAddTask}
                onEditTask={onEditTask}
                onToggleTask={onToggleTask}
                onDeleteTask={onDeleteTask}
              />
            ))}
          </div>
        )}
      </SortableContext>
    </section>
  );
}
