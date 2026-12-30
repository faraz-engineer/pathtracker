"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { Briefcase, Calendar, GripVertical, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { pageVariants } from "@/lib/motion";
import {
  APPLICATION_STAGE_META,
  APPLICATION_STAGES,
  type ApplicationCardItem,
  type ApplicationStage,
} from "@/features/applications/types";
import { moveApplicationStageAction } from "@/features/applications/actions";
import { ApplicationDetailDrawer } from "@/features/applications/components/application-detail-drawer";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toaster";

interface ApplicationsBoardProps {
  initialApplications: ApplicationCardItem[];
}

/**
 * 6-column Kanban board (Saved, Applied, Test, Interview, Offer, Rejected)
 * using @dnd-kit with keyboard support, DragOverlay, and optimistic rollback.
 */
export function ApplicationsBoard({ initialApplications }: ApplicationsBoardProps) {
  const router = useRouter();
  const [prevInitial, setPrevInitial] = React.useState(initialApplications);
  const [applications, setApplications] = React.useState(initialApplications);

  if (prevInitial !== initialApplications) {
    setPrevInitial(initialApplications);
    setApplications(initialApplications);
  }

  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [selectedApp, setSelectedApp] = React.useState<ApplicationCardItem | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const activeCard = React.useMemo(
    () => applications.find((a) => a.id === activeId) ?? null,
    [applications, activeId]
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);

    const draggedItem = applications.find((a) => a.id === draggedId);
    if (!draggedItem) return;

    let targetStage: ApplicationStage = draggedItem.stage;
    if ((APPLICATION_STAGES as readonly string[]).includes(overId)) {
      targetStage = overId as ApplicationStage;
    } else {
      const overItem = applications.find((a) => a.id === overId);
      if (overItem) {
        targetStage = overItem.stage;
      }
    }

    if (targetStage === draggedItem.stage && draggedId === overId) {
      return;
    }

    const previousSnapshot = applications;
    const nowIso = new Date().toISOString();

    setApplications((curr) =>
      curr.map((item) =>
        item.id === draggedId
          ? {
              ...item,
              stage: targetStage,
              stage_history:
                item.stage === targetStage
                  ? item.stage_history
                  : [...item.stage_history, { stage: targetStage, changed_at: nowIso }],
            }
          : item
      )
    );

    const res = await moveApplicationStageAction({
      id: draggedId,
      stage: targetStage,
      sortOrder: 0,
    });

    if (!res.ok) {
      // Roll back optimistic state if server fails
      setApplications(previousSnapshot);
      toast.error(res.error ?? "Failed to move application. Reverted.");
      return;
    }

    if (targetStage !== draggedItem.stage) {
      toast.success(
        `Moved ${draggedItem.job.company} to ${APPLICATION_STAGE_META[targetStage].label}`
      );
    }
    router.refresh();
  };

  return (
    <>
      <motion.div
        variants={pageVariants}
        initial="initial"
        animate="animate"
        className="mx-auto flex w-full max-w-[1320px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        <SectionHeader
          overline="Pipeline Kanban"
          title="Applications Board"
          description="Drag cards across stages (or use Space/Arrow keys) to track tests, interviews, and offers. Click any card for notes, dates, and stage history."
          action={
            <Button asChild variant="secondary">
              <Link href="/jobs">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Browse Jobs</span>
              </Link>
            </Button>
          }
        />

        {applications.length === 0 ? (
          <EmptyState
            title="No applications on your board yet"
            description="Add a job posting on the Jobs page and click 'Save as Application' to move it onto this Kanban board."
            action={
              <Button asChild variant="primary">
                <Link href="/jobs">Go to Jobs</Link>
              </Button>
            }
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {APPLICATION_STAGES.map((stage) => {
                const items = applications.filter((a) => a.stage === stage);
                return (
                  <KanbanColumn
                    key={stage}
                    stage={stage}
                    items={items}
                    onSelectCard={(app) => setSelectedApp(app)}
                  />
                );
              })}
            </div>

            <DragOverlay>
              {activeCard ? <KanbanCardPreview application={activeCard} /> : null}
            </DragOverlay>
          </DndContext>
        )}
      </motion.div>

      <ApplicationDetailDrawer
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onSaved={() => router.refresh()}
      />
    </>
  );
}

interface KanbanColumnProps {
  stage: ApplicationStage;
  items: ApplicationCardItem[];
  onSelectCard: (app: ApplicationCardItem) => void;
}

function KanbanColumn({ stage, items, onSelectCard }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const meta = APPLICATION_STAGE_META[stage];

  return (
    <section
      ref={setNodeRef}
      aria-label={`${meta.label} column`}
      className={cn(
        "bg-subtle/50 border-hairline flex min-h-[240px] flex-col gap-2.5 rounded-xl border p-2.5 transition-colors",
        isOver && "border-accent-border bg-accent-soft/25"
      )}
    >
      <div className="flex items-center justify-between gap-2 px-1 py-0.5">
        <Badge variant={meta.tone} dot>
          {meta.label}
        </Badge>
        <span className="type-mono-num text-muted text-xs">{items.length}</span>
      </div>

      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2">
          {items.map((app) => (
            <SortableApplicationCard
              key={app.id}
              application={app}
              onSelect={() => onSelectCard(app)}
            />
          ))}
        </div>
      </SortableContext>
    </section>
  );
}

function SortableApplicationCard({
  application,
  onSelect,
}: {
  application: ApplicationCardItem;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: application.id,
    data: { stage: application.stage },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className={cn(isDragging && "opacity-40")}>
      <Card variant="interactive" padding="compact" className="cursor-pointer">
        <div className="flex items-start gap-1.5">
          <button
            type="button"
            aria-label={`Drag ${application.job.company}`}
            className="text-muted hover:text-foreground mt-0.5 cursor-grab touch-none rounded-[4px] p-0.5 active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onSelect}
            className="min-w-0 flex-1 cursor-pointer text-left"
          >
            <p className="text-foreground truncate text-xs font-semibold">
              {application.job.company}
            </p>
            <p className="text-secondary mt-0.5 line-clamp-2 text-[11px] leading-snug">
              {application.job.title}
            </p>

            <div className="text-muted mt-2 flex flex-wrap items-center gap-2 text-[10px]">
              {(application.interview_date || application.test_date) && (
                <span className="type-mono-num inline-flex items-center gap-1">
                  <Calendar className="text-accent h-3 w-3" aria-hidden="true" />
                  <span>{application.interview_date ?? application.test_date}</span>
                </span>
              )}
              {application.contact_person && (
                <span className="inline-flex items-center gap-1 truncate">
                  <User className="h-3 w-3" aria-hidden="true" />
                  <span className="truncate">{application.contact_person}</span>
                </span>
              )}
            </div>
          </button>
        </div>
      </Card>
    </div>
  );
}

function KanbanCardPreview({ application }: { application: ApplicationCardItem }) {
  return (
    <Card variant="elevated" padding="compact" className="w-56 rotate-1 shadow-lg">
      <p className="text-foreground truncate text-xs font-semibold">{application.job.company}</p>
      <p className="text-secondary mt-0.5 truncate text-[11px]">{application.job.title}</p>
    </Card>
  );
}
