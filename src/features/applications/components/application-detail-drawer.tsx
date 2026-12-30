"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ArrowUpRight, Calendar, Clock, FileText, Trash2, User } from "lucide-react";
import { applicationDetailSchema } from "@/lib/validations/entities";
import {
  APPLICATION_STAGE_META,
  APPLICATION_STAGES,
  type ApplicationCardItem,
} from "@/features/applications/types";
import {
  deleteApplicationAction,
  updateApplicationDetailsAction,
} from "@/features/applications/actions";
import { Badge } from "@/components/ui/badge";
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

type DetailFormValues = z.input<typeof applicationDetailSchema>;

interface ApplicationDetailDrawerProps {
  application: ApplicationCardItem | null;
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Vaul detail drawer for an application card: edits notes, interview/test dates,
 * contact person, documents used, stage, and displays the stage change timeline.
 */
export function ApplicationDetailDrawer({
  application,
  onClose,
  onSaved,
}: ApplicationDetailDrawerProps) {
  const [prevAppId, setPrevAppId] = React.useState<string | null>(application?.id ?? null);
  const [docsInput, setDocsInput] = React.useState((application?.documents_used ?? []).join(", "));
  const [deleting, setDeleting] = React.useState(false);

  const form = useForm<DetailFormValues>({
    resolver: zodResolver(applicationDetailSchema),
    defaultValues: {
      stage: application?.stage ?? "saved",
      appliedAt: application?.applied_at ?? "",
      testDate: application?.test_date ?? "",
      interviewDate: application?.interview_date ?? "",
      contactPerson: application?.contact_person ?? "",
      documentsUsed: application?.documents_used ?? [],
      nextStep: application?.next_step ?? "",
      notes: application?.notes ?? "",
    },
  });

  if ((application?.id ?? null) !== prevAppId) {
    setPrevAppId(application?.id ?? null);
    setDocsInput((application?.documents_used ?? []).join(", "));
  }

  React.useEffect(() => {
    if (application) {
      form.reset({
        stage: application.stage,
        appliedAt: application.applied_at ?? "",
        testDate: application.test_date ?? "",
        interviewDate: application.interview_date ?? "",
        contactPerson: application.contact_person ?? "",
        documentsUsed: application.documents_used ?? [],
        nextStep: application.next_step ?? "",
        notes: application.notes ?? "",
      });
    }
  }, [application, form]);

  const onSubmit = async (values: DetailFormValues) => {
    if (!application) return;

    const docs = docsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    const res = await updateApplicationDetailsAction(application.id, {
      ...values,
      documentsUsed: docs,
    });

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save application details.");
      return;
    }

    toast.success("Application updated");
    onClose();
    onSaved();
  };

  const handleDelete = async () => {
    if (!application) return;
    setDeleting(true);
    const res = await deleteApplicationAction(application.id);
    setDeleting(false);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to delete application.");
      return;
    }

    toast.info("Application removed from board");
    onClose();
    onSaved();
  };

  return (
    <Drawer
      open={application !== null}
      onOpenChange={(open) => !open && onClose()}
      direction="right"
    >
      <DrawerContent direction="right" className="max-w-lg">
        {application && (
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
            <DrawerHeader>
              <div className="mb-1 flex items-center gap-2">
                <Badge variant={APPLICATION_STAGE_META[application.stage].tone} dot>
                  {APPLICATION_STAGE_META[application.stage].label}
                </Badge>
                <span className="type-mono-num text-muted text-xs">{application.job.country}</span>
              </div>
              <DrawerTitle className="flex items-center gap-2">
                <span>{application.job.company}</span>
                {application.job.url && (
                  <a
                    href={application.job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open job posting"
                    className="text-muted hover:text-accent"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </DrawerTitle>
              <DrawerDescription>{application.job.title}</DrawerDescription>
            </DrawerHeader>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField id="app-stage" label="Stage" required>
                <Controller
                  control={form.control}
                  name="stage"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="app-stage">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {APPLICATION_STAGES.map((stage) => (
                          <SelectItem key={stage} value={stage}>
                            {APPLICATION_STAGE_META[stage].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField id="app-applied" label="Applied Date">
                <Input id="app-applied" type="date" {...form.register("appliedAt")} />
              </FormField>

              <FormField id="app-test-date" label="Test Date">
                <Input
                  id="app-test-date"
                  type="date"
                  leadingIcon={<Calendar className="h-3.5 w-3.5" />}
                  {...form.register("testDate")}
                />
              </FormField>

              <FormField id="app-interview-date" label="Interview Date">
                <Input
                  id="app-interview-date"
                  type="date"
                  leadingIcon={<Calendar className="h-3.5 w-3.5" />}
                  {...form.register("interviewDate")}
                />
              </FormField>
            </div>

            <FormField id="app-contact" label="Contact Person / Recruiter">
              <Input
                id="app-contact"
                leadingIcon={<User className="h-3.5 w-3.5" />}
                placeholder="e.g. HR Talent Team / LinkedIn contact"
                {...form.register("contactPerson")}
              />
            </FormField>

            <FormField
              id="app-docs"
              label="Documents Used"
              hint="Comma-separated list (e.g. IT MTO CV v2, BS CS Transcript, FFC Letter)"
            >
              <Input
                id="app-docs"
                leadingIcon={<FileText className="h-3.5 w-3.5" />}
                value={docsInput}
                onChange={(e) => setDocsInput(e.target.value)}
                placeholder="IT MTO CV v2, BS CS Transcript"
              />
            </FormField>

            <FormField id="app-next" label="Next Step">
              <Input
                id="app-next"
                placeholder="e.g. Complete numerical reasoning practice test"
                {...form.register("nextStep")}
              />
            </FormField>

            <FormField id="app-notes" label="Notes">
              <Input
                id="app-notes"
                placeholder="Panel feedback, test topics, salary/relocation notes..."
                {...form.register("notes")}
              />
            </FormField>

            {/* Stage Change Timeline */}
            <div className="border-hairline flex flex-col gap-2.5 border-t pt-4">
              <span className="type-overline text-muted flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stage Timeline</span>
              </span>

              {application.stage_history.length === 0 ? (
                <p className="text-muted text-xs">No stage transitions recorded yet.</p>
              ) : (
                <ol className="relative flex flex-col gap-2 pl-4">
                  <span
                    aria-hidden="true"
                    className="bg-hairline absolute top-1.5 bottom-1.5 left-1.5 w-px"
                  />
                  {application.stage_history.map((entry, idx) => (
                    <li
                      key={`${entry.stage}-${idx}`}
                      className="relative flex items-start gap-2 text-xs"
                    >
                      <span
                        aria-hidden="true"
                        className="bg-accent border-canvas absolute top-1.5 -left-[13px] h-2 w-2 rounded-full border"
                      />
                      <div className="flex flex-col">
                        <span className="text-foreground font-medium">
                          {APPLICATION_STAGE_META[entry.stage]?.label ?? entry.stage}
                        </span>
                        <span className="type-mono-num text-muted text-[11px]">
                          {format(new Date(entry.changed_at), "MMM d, yyyy · HH:mm")}
                        </span>
                        {entry.note && (
                          <span className="text-secondary text-[11px]">{entry.note}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <DrawerFooter className="mt-4 sm:justify-between">
              <Button
                type="button"
                variant="danger-outline"
                loading={deleting}
                onClick={handleDelete}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </Button>
              <div className="flex items-center gap-2">
                <DrawerClose asChild>
                  <Button type="button" variant="outline">
                    Close
                  </Button>
                </DrawerClose>
                <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>
                  Save Details
                </Button>
              </div>
            </DrawerFooter>
          </form>
        )}
      </DrawerContent>
    </Drawer>
  );
}
