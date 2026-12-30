"use client";

import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { listItemLayoutTransition, SPRING_SNAPPY } from "@/lib/motion";
import {
  MILESTONE_STATUS_LABEL,
  MILESTONE_TRACK_LABEL,
  type MilestoneStatus,
  type RoadmapMilestone,
  type RoadmapTask,
} from "@/features/roadmap/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface MilestoneCardProps {
  milestone: RoadmapMilestone;
  compact?: boolean;
  onCycleStatus: (milestone: RoadmapMilestone) => void;
  onEditMilestone: (milestone: RoadmapMilestone) => void;
  onDeleteMilestone: (milestone: RoadmapMilestone) => void;
  onAddTask: (milestone: RoadmapMilestone) => void;
  onEditTask: (task: RoadmapTask, milestone: RoadmapMilestone) => void;
  onToggleTask: (task: RoadmapTask) => void;
  onDeleteTask: (task: RoadmapTask) => void;
}

const statusTone: Record<MilestoneStatus, "neutral" | "info" | "accent"> = {
  planned: "neutral",
  in_progress: "info",
  completed: "accent",
};

/**
 * Sortable milestone card with drag handle, animated completion toggle,
 * target date & track badges, and expandable linked tasks list.
 */
export function MilestoneCard({
  milestone,
  compact = false,
  onCycleStatus,
  onEditMilestone,
  onDeleteMilestone,
  onAddTask,
  onEditTask,
  onToggleTask,
  onDeleteTask,
}: MilestoneCardProps) {
  const [expanded, setExpanded] = React.useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: milestone.id,
    data: { phase: milestone.horizon },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isDone = milestone.status === "completed";
  const isInProgress = milestone.status === "in_progress";
  const doneTasks = milestone.tasks.filter((t) => t.status === "done").length;

  return (
    <div ref={setNodeRef} style={style} className={cn("relative", isDragging && "z-30 opacity-85")}>
      <Card
        variant={isDragging ? "elevated" : "interactive"}
        padding="compact"
        className={cn(
          "transition-colors duration-200",
          isDone && "border-accent-border/60 bg-surface/80"
        )}
      >
        <div className="flex items-start gap-2.5">
          {/* Drag Handle */}
          <button
            type="button"
            aria-label={`Reorder ${milestone.title}`}
            className="text-muted hover:text-foreground mt-0.5 cursor-grab touch-none rounded-[5px] p-1 active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Animated Status Toggle */}
          <button
            type="button"
            onClick={() => onCycleStatus(milestone)}
            aria-label={`Cycle status for ${milestone.title} (currently ${MILESTONE_STATUS_LABEL[milestone.status]})`}
            className={cn(
              "mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors",
              isDone
                ? "bg-accent border-accent text-accent-fg"
                : isInProgress
                  ? "bg-info-soft border-info-border text-info"
                  : "border-border-strong bg-surface text-muted hover:border-accent"
            )}
          >
            <motion.span
              key={milestone.status}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING_SNAPPY}
              className="flex items-center justify-center"
            >
              {isDone ? (
                <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
              ) : isInProgress ? (
                <Clock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Circle className="h-2.5 w-2.5" aria-hidden="true" />
              )}
            </motion.span>
          </button>

          {/* Main Content */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <h3
                  className={cn(
                    "text-[14px] leading-snug font-semibold transition-colors",
                    isDone ? "text-muted line-through" : "text-foreground"
                  )}
                >
                  {milestone.title}
                </h3>

                {!compact && milestone.description && (
                  <p className="type-body-sm text-muted mt-1 line-clamp-2">
                    {milestone.description}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${milestone.title}`}
                  onClick={() => onEditMilestone(milestone)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Delete ${milestone.title}`}
                  onClick={() => onDeleteMilestone(milestone)}
                  className="hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Metadata Badges */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <Badge variant={statusTone[milestone.status]} dot>
                {MILESTONE_STATUS_LABEL[milestone.status]}
              </Badge>
              {compact && <Badge variant="outline">{milestone.horizon}</Badge>}
              <Badge variant="neutral">{MILESTONE_TRACK_LABEL[milestone.track]}</Badge>
              {milestone.due_date && (
                <span className="type-mono-num text-muted inline-flex items-center gap-1 px-1.5 text-[11px]">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  <span>{milestone.due_date}</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="text-secondary hover:text-foreground ml-auto inline-flex cursor-pointer items-center gap-1 rounded-[5px] px-1.5 py-0.5 text-xs font-medium transition-colors"
              >
                {expanded ? (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="type-mono-num">
                  {doneTasks}/{milestone.tasks.length} tasks
                </span>
              </button>
            </div>

            {/* Expandable Linked Tasks */}
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="border-hairline mt-3 flex flex-col gap-2 border-t pt-3">
                    {milestone.tasks.length === 0 ? (
                      <p className="text-muted text-xs">No linked tasks yet.</p>
                    ) : (
                      <ul className="flex flex-col gap-1.5">
                        <AnimatePresence initial={false}>
                          {milestone.tasks.map((task) => {
                            const taskDone = task.status === "done";
                            return (
                              <motion.li
                                key={task.id}
                                layout
                                transition={listItemLayoutTransition}
                                className="bg-subtle/70 border-hairline flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
                              >
                                <button
                                  type="button"
                                  onClick={() => onToggleTask(task)}
                                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                                >
                                  <span
                                    className={cn(
                                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                                      taskDone
                                        ? "bg-accent border-accent text-accent-fg"
                                        : "border-border-strong bg-surface"
                                    )}
                                  >
                                    {taskDone && (
                                      <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                                    )}
                                  </span>
                                  <span
                                    className={cn(
                                      "truncate text-xs",
                                      taskDone ? "text-muted line-through" : "text-foreground"
                                    )}
                                  >
                                    {task.title}
                                  </span>
                                </button>

                                <div className="flex shrink-0 items-center gap-1">
                                  {task.due_date && (
                                    <span className="type-mono-num text-muted hidden text-[10px] sm:inline">
                                      {task.due_date}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onEditTask(task, milestone)}
                                    aria-label={`Edit task ${task.title}`}
                                    className="text-muted hover:text-foreground cursor-pointer p-1"
                                  >
                                    <Pencil className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTask(task)}
                                    aria-label={`Delete task ${task.title}`}
                                    className="text-muted hover:text-danger cursor-pointer p-1"
                                  >
                                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </motion.li>
                            );
                          })}
                        </AnimatePresence>
                      </ul>
                    )}

                    <div className="pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onAddTask(milestone)}
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                        <span>Add Linked Task</span>
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Card>
    </div>
  );
}
