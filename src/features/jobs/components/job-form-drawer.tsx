"use client";

import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link2 } from "lucide-react";
import { jobPostingSchema } from "@/lib/validations/entities";
import type { JobPosting } from "@/features/jobs/types";
import { createJobAction, updateJobAction } from "@/features/jobs/actions";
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

type JobFormValues = z.input<typeof jobPostingSchema>;

interface JobFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: JobPosting | null;
  onSaved: () => void;
}

/**
 * Vaul drawer for manually adding/editing a job posting by pasting a link
 * and filling structured fields. Automatically creates 7d/3d/1d deadline reminders.
 */
export function JobFormDrawer({ open, onOpenChange, job, onSaved }: JobFormDrawerProps) {
  const isEditing = job !== null;

  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobPostingSchema),
    defaultValues: {
      company: job?.company ?? "",
      title: job?.title ?? "",
      url: job?.url ?? "",
      location: job?.location ?? "",
      country: job?.country ?? "Pakistan",
      category: job?.category ?? "mto",
      deadline: job?.deadline ?? "",
      status: job?.status ?? "open",
      notes: job?.notes ?? "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        company: job?.company ?? "",
        title: job?.title ?? "",
        url: job?.url ?? "",
        location: job?.location ?? "",
        country: job?.country ?? "Pakistan",
        category: job?.category ?? "mto",
        deadline: job?.deadline ?? "",
        status: job?.status ?? "open",
        notes: job?.notes ?? "",
      });
    }
  }, [open, job, form]);

  const onSubmit = async (values: JobFormValues) => {
    const res = isEditing ? await updateJobAction(job.id, values) : await createJobAction(values);

    if (!res.ok) {
      toast.error(res.error ?? "Unable to save job posting.");
      return;
    }

    toast.success(
      isEditing
        ? "Job posting updated"
        : values.deadline
          ? "Job added & 7d/3d/1d reminders scheduled"
          : "Job posting added"
    );
    onOpenChange(false);
    onSaved();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="bottom">
      <DrawerContent direction="bottom" className="mx-auto max-w-xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <DrawerHeader>
            <DrawerTitle>{isEditing ? "Edit Job Posting" : "Add Job Posting"}</DrawerTitle>
            <DrawerDescription>
              Paste the job link and fill in the details below. Setting a deadline automatically
              schedules 7-day, 3-day, and 1-day reminders.
            </DrawerDescription>
          </DrawerHeader>

          <FormField
            id="jf-url"
            label="Job Link (Paste URL)"
            error={form.formState.errors.url?.message}
          >
            <Input
              id="jf-url"
              type="url"
              leadingIcon={<Link2 className="h-3.5 w-3.5" />}
              placeholder="https://careers.ffc.com.pk/..."
              error={Boolean(form.formState.errors.url)}
              {...form.register("url")}
            />
          </FormField>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormField
              id="jf-company"
              label="Company"
              required
              error={form.formState.errors.company?.message}
            >
              <Input
                id="jf-company"
                placeholder="e.g. Fauji Fertilizer Company"
                error={Boolean(form.formState.errors.company)}
                {...form.register("company")}
              />
            </FormField>

            <FormField
              id="jf-title"
              label="Role Title"
              required
              error={form.formState.errors.title?.message}
            >
              <Input
                id="jf-title"
                placeholder="e.g. Management Trainee Officer (IT)"
                error={Boolean(form.formState.errors.title)}
                {...form.register("title")}
              />
            </FormField>

            <FormField id="jf-category" label="Category" required>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="jf-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mto">MTO</SelectItem>
                      <SelectItem value="graduate_trainee">Graduate Trainee</SelectItem>
                      <SelectItem value="it_officer">IT Officer</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              id="jf-country"
              label="Country"
              required
              error={form.formState.errors.country?.message}
            >
              <Input
                id="jf-country"
                placeholder="Pakistan, UAE, Qatar..."
                error={Boolean(form.formState.errors.country)}
                {...form.register("country")}
              />
            </FormField>

            <FormField
              id="jf-deadline"
              label="Application Deadline"
              error={form.formState.errors.deadline?.message}
            >
              <Input
                id="jf-deadline"
                type="date"
                error={Boolean(form.formState.errors.deadline)}
                {...form.register("deadline")}
              />
            </FormField>

            <FormField id="jf-status" label="Status">
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value ?? "open"} onValueChange={field.onChange}>
                    <SelectTrigger id="jf-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="watching">Watching</SelectItem>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="applied">Applied</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <FormField id="jf-notes" label="Notes" error={form.formState.errors.notes?.message}>
            <Input
              id="jf-notes"
              placeholder="Eligibility cutoffs, required documents, referral notes..."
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
              {isEditing ? "Save Changes" : "Add Job Posting"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
