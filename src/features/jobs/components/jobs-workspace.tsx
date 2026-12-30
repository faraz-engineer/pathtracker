"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays } from "date-fns";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookmarkCheck,
  BookmarkPlus,
  CalendarClock,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
} from "lucide-react";
import { pageVariants } from "@/lib/motion";
import { JOB_CATEGORY_LABEL, JOB_STATUS_LABEL, type JobPosting } from "@/features/jobs/types";
import { deleteJobAction, saveJobAsApplicationAction } from "@/features/jobs/actions";
import { JobFormDrawer } from "@/features/jobs/components/job-form-drawer";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toaster";

interface JobsWorkspaceProps {
  initialJobs: JobPosting[];
  serverNowIso: string;
}

function getDeadlineBadgeInfo(
  deadline: string | null,
  now: Date
): {
  label: string;
  tone: "danger" | "warning" | "info" | "neutral";
  daysLeft: number | null;
} {
  if (!deadline) {
    return { label: "No deadline", tone: "neutral", daysLeft: null };
  }
  const daysLeft = differenceInCalendarDays(new Date(`${deadline}T00:00:00Z`), now);
  if (daysLeft < 0) {
    return { label: `Closed ${Math.abs(daysLeft)}d ago`, tone: "danger", daysLeft };
  }
  if (daysLeft === 0) {
    return { label: "Closes today", tone: "danger", daysLeft };
  }
  if (daysLeft <= 3) {
    return { label: `${daysLeft}d left`, tone: "danger", daysLeft };
  }
  if (daysLeft <= 7) {
    return { label: `${daysLeft}d left`, tone: "warning", daysLeft };
  }
  if (daysLeft <= 14) {
    return { label: `${daysLeft}d left`, tone: "info", daysLeft };
  }
  return { label: `${daysLeft}d left`, tone: "neutral", daysLeft };
}

/**
 * Jobs tracker with Closing Soon banner, Table & Card views, search,
 * multi-attribute filters, sorting, auto-reminders, and "Save as Application".
 */
export function JobsWorkspace({ initialJobs, serverNowIso }: JobsWorkspaceProps) {
  const router = useRouter();
  const nowDate = React.useMemo(() => new Date(serverNowIso), [serverNowIso]);

  const [prevInitial, setPrevInitial] = React.useState(initialJobs);
  const [jobs, setJobs] = React.useState(initialJobs);
  if (prevInitial !== initialJobs) {
    setPrevInitial(initialJobs);
    setJobs(initialJobs);
  }

  const [viewMode, setViewMode] = React.useState<"table" | "cards">("table");
  const [search, setSearch] = React.useState("");
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [countryFilter, setCountryFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [deadlineFilter, setDeadlineFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<"deadline_asc" | "newest" | "company_asc">(
    "deadline_asc"
  );

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingJob, setEditingJob] = React.useState<JobPosting | null>(null);
  const [savingAppId, setSavingAppId] = React.useState<string | null>(null);

  const companies = React.useMemo(
    () => Array.from(new Set(jobs.map((j) => j.company))).sort((a, b) => a.localeCompare(b)),
    [jobs]
  );

  const countries = React.useMemo(
    () => Array.from(new Set(jobs.map((j) => j.country))).sort((a, b) => a.localeCompare(b)),
    [jobs]
  );

  const closingSoonJobs = React.useMemo(() => {
    return jobs
      .filter((job) => {
        if (!job.deadline || job.status === "closed" || job.status === "archived") return false;
        const d = differenceInCalendarDays(new Date(`${job.deadline}T00:00:00Z`), nowDate);
        return d >= 0 && d <= 7;
      })
      .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
  }, [jobs, nowDate]);

  const filteredJobs = React.useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = jobs.filter((job) => {
      if (
        q &&
        !job.company.toLowerCase().includes(q) &&
        !job.title.toLowerCase().includes(q) &&
        !job.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (companyFilter !== "all" && job.company !== companyFilter) return false;
      if (countryFilter !== "all" && job.country !== countryFilter) return false;
      if (categoryFilter !== "all" && job.category !== categoryFilter) return false;
      if (statusFilter !== "all" && job.status !== statusFilter) return false;

      if (deadlineFilter !== "all") {
        if (!job.deadline) return false;
        const d = differenceInCalendarDays(new Date(`${job.deadline}T00:00:00Z`), nowDate);
        if (deadlineFilter === "overdue" && d >= 0) return false;
        if (deadlineFilter === "7d" && (d < 0 || d > 7)) return false;
        if (deadlineFilter === "14d" && (d < 0 || d > 14)) return false;
        if (deadlineFilter === "30d" && (d < 0 || d > 30)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "company_asc") return a.company.localeCompare(b.company);
      if (sortBy === "newest") return b.created_at.localeCompare(a.created_at);
      if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
      if (a.deadline) return -1;
      if (b.deadline) return 1;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [
    jobs,
    search,
    companyFilter,
    countryFilter,
    categoryFilter,
    statusFilter,
    deadlineFilter,
    sortBy,
    nowDate,
  ]);

  const handleDelete = async (job: JobPosting) => {
    const prev = jobs;
    setJobs((curr) => curr.filter((j) => j.id !== job.id));
    const res = await deleteJobAction(job.id);
    if (!res.ok) {
      setJobs(prev);
      toast.error(res.error ?? "Unable to delete job.");
      return;
    }
    toast.info(`Removed ${job.company} — ${job.title}`);
    router.refresh();
  };

  const handleSaveAsApplication = async (job: JobPosting) => {
    setSavingAppId(job.id);
    const res = await saveJobAsApplicationAction(job.id);
    setSavingAppId(null);

    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Unable to save as application.");
      return;
    }

    setJobs((curr) =>
      curr.map((j) => (j.id === job.id ? { ...j, application_id: res.data!.applicationId } : j))
    );
    toast.success("Saved to Applications board", {
      description: `${job.company} — ${job.title}`,
    });
    router.refresh();
  };

  const columns: readonly DataTableColumn<JobPosting>[] = [
    {
      key: "role",
      header: "Company & Role",
      render: (row) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-foreground font-medium">{row.company}</span>
            {row.url && (
              <a
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${row.company} posting`}
                className="text-muted hover:text-accent"
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
          <span className="text-secondary text-xs">{row.title}</span>
        </div>
      ),
    },
    {
      key: "country",
      header: "Country",
      render: (row) => <span className="text-secondary text-xs">{row.country}</span>,
    },
    {
      key: "category",
      header: "Category",
      render: (row) => <Badge variant="neutral">{JOB_CATEGORY_LABEL[row.category]}</Badge>,
    },
    {
      key: "deadline",
      header: "Deadline",
      render: (row) => {
        const info = getDeadlineBadgeInfo(row.deadline, nowDate);
        return (
          <div className="flex flex-col gap-0.5">
            <Badge variant={info.tone} dot>
              {info.label}
            </Badge>
            {row.deadline && (
              <span className="type-mono-num text-muted text-[10px]">{row.deadline}</span>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <Badge variant="outline">{JOB_STATUS_LABEL[row.status]}</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {row.application_id ? (
            <Button asChild size="sm" variant="secondary">
              <Link href="/applications">
                <BookmarkCheck className="text-accent h-3.5 w-3.5" aria-hidden="true" />
                <span>In Board</span>
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={savingAppId === row.id}
              onClick={() => handleSaveAsApplication(row)}
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save as App</span>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${row.title}`}
            onClick={() => {
              setEditingJob(row);
              setDrawerOpen(true);
            }}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${row.title}`}
            onClick={() => handleDelete(row)}
            className="hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
          overline="Manual Job Link Tracker"
          title="Job Postings"
          description="Paste MTO and international graduate job links, track closing deadlines with automatic 7d/3d/1d reminders, and promote postings to your Applications board."
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setEditingJob(null);
                setDrawerOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Job</span>
            </Button>
          }
        />

        {/* Closing Soon Section */}
        {closingSoonJobs.length > 0 && (
          <Card variant="elevated" padding="default">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="text-warning h-4 w-4" aria-hidden="true" />
                <h2 className="type-h3 text-foreground">Closing Soon (Next 7 Days)</h2>
              </div>
              <Badge variant="warning" dot>
                {closingSoonJobs.length} urgent
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {closingSoonJobs.slice(0, 3).map((job) => {
                const info = getDeadlineBadgeInfo(job.deadline, nowDate);
                return (
                  <div
                    key={job.id}
                    className="bg-subtle/70 border-hairline flex flex-col justify-between gap-2 rounded-lg border p-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-foreground truncate text-xs font-semibold">
                          {job.company}
                        </span>
                        <Badge variant={info.tone} dot>
                          {info.label}
                        </Badge>
                      </div>
                      <p className="text-secondary mt-1 truncate text-xs">{job.title}</p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="type-mono-num text-muted text-[11px]">{job.deadline}</span>
                      {!job.application_id && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          loading={savingAppId === job.id}
                          onClick={() => handleSaveAsApplication(job)}
                        >
                          Save as App
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Search, Filters, Sorting, and View Toggle */}
        <Card padding="compact" spotlight={false}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="w-full sm:max-w-xs">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search company, role, or notes..."
                  aria-label="Search job postings"
                  leadingIcon={<Search className="h-3.5 w-3.5" />}
                />
              </div>

              <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "table" | "cards")}>
                <TabsList variant="pill">
                  <TabsTrigger value="table">
                    <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Table</span>
                  </TabsTrigger>
                  <TabsTrigger value="cards">
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cards</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <Select value={companyFilter} onValueChange={setCompanyFilter}>
                <SelectTrigger aria-label="Filter by company">
                  <SelectValue placeholder="Company" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Companies</SelectItem>
                  {companies.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={countryFilter} onValueChange={setCountryFilter}>
                <SelectTrigger aria-label="Filter by country">
                  <SelectValue placeholder="Country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Countries</SelectItem>
                  {countries.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger aria-label="Filter by category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="mto">MTO</SelectItem>
                  <SelectItem value="graduate_trainee">Graduate Trainee</SelectItem>
                  <SelectItem value="it_officer">IT Officer</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger aria-label="Filter by status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="watching">Watching</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="applied">Applied</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>

              <Select value={deadlineFilter} onValueChange={setDeadlineFilter}>
                <SelectTrigger aria-label="Filter by deadline range">
                  <SelectValue placeholder="Deadline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Deadline</SelectItem>
                  <SelectItem value="7d">Next 7 days</SelectItem>
                  <SelectItem value="14d">Next 14 days</SelectItem>
                  <SelectItem value="30d">Next 30 days</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={sortBy}
                onValueChange={(v) => setSortBy(v as "deadline_asc" | "newest" | "company_asc")}
              >
                <SelectTrigger aria-label="Sort jobs">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deadline_asc">Deadline (Soonest)</SelectItem>
                  <SelectItem value="newest">Newest Added</SelectItem>
                  <SelectItem value="company_asc">Company (A–Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        {/* Table or Card Grid */}
        {filteredJobs.length === 0 ? (
          <EmptyState
            title={jobs.length === 0 ? "No job postings yet" : "No jobs match your filters"}
            description={
              jobs.length === 0
                ? "Paste a link for an FFC, Fatima, HUBCO, PARCO, or GCC graduate role to track its deadline."
                : "Try clearing search or filter criteria above."
            }
            action={
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  setEditingJob(null);
                  setDrawerOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Job Posting</span>
              </Button>
            }
          />
        ) : viewMode === "table" ? (
          <Card padding="default" spotlight={false}>
            <DataTable data={filteredJobs} columns={columns} getRowKey={(row) => row.id} />
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredJobs.map((job) => {
              const info = getDeadlineBadgeInfo(job.deadline, nowDate);
              return (
                <Card key={job.id} variant="interactive">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="type-overline text-muted">{job.country}</span>
                        <CardTitle className="mt-0.5 truncate">{job.company}</CardTitle>
                      </div>
                      <Badge variant={info.tone} dot>
                        {info.label}
                      </Badge>
                    </div>
                    <p className="text-secondary text-[13px] font-medium">{job.title}</p>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="neutral">{JOB_CATEGORY_LABEL[job.category]}</Badge>
                      <Badge variant="outline">{JOB_STATUS_LABEL[job.status]}</Badge>
                      {job.deadline && (
                        <span className="type-mono-num text-muted text-[11px]">{job.deadline}</span>
                      )}
                    </div>

                    {job.notes && (
                      <p className="type-body-sm text-muted line-clamp-2">{job.notes}</p>
                    )}

                    <div className="border-hairline mt-auto flex items-center justify-between gap-2 border-t pt-3">
                      {job.application_id ? (
                        <Button asChild size="sm" variant="secondary">
                          <Link href="/applications">
                            <BookmarkCheck className="text-accent h-3.5 w-3.5" />
                            <span>In Board</span>
                          </Link>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          loading={savingAppId === job.id}
                          onClick={() => handleSaveAsApplication(job)}
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                          <span>Save as Application</span>
                        </Button>
                      )}

                      <div className="flex items-center gap-1">
                        {job.url && (
                          <Button asChild size="icon-sm" variant="ghost">
                            <a
                              href={job.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${job.company} link`}
                            >
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Edit ${job.title}`}
                          onClick={() => {
                            setEditingJob(job);
                            setDrawerOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Delete ${job.title}`}
                          onClick={() => handleDelete(job)}
                          className="hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </motion.div>

      <JobFormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        job={editingJob}
        onSaved={() => router.refresh()}
      />
    </>
  );
}
