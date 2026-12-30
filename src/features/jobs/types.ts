export type JobCategory =
  | "mto"
  | "graduate_trainee"
  | "it_officer"
  | "other"
  | "pakistan_mto"
  | "international_graduate"
  | "internship"
  | "graduate_scheme";

export type JobStatus = "watching" | "open" | "applied" | "closed" | "archived";

export interface JobPosting {
  id: string;
  user_id: string;
  company: string;
  title: string;
  url: string | null;
  location: string;
  country: string;
  category: JobCategory;
  deadline: string | null;
  status: JobStatus;
  notes: string;
  created_at: string;
  updated_at: string;
  application_id: string | null;
}

export const JOB_CATEGORY_LABEL: Record<JobCategory, string> = {
  mto: "MTO",
  graduate_trainee: "Graduate Trainee",
  it_officer: "IT Officer",
  other: "Other",
  pakistan_mto: "MTO",
  international_graduate: "Graduate Trainee",
  internship: "Other",
  graduate_scheme: "Graduate Trainee",
};

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  watching: "Watching",
  open: "Open",
  applied: "Applied",
  closed: "Closed",
  archived: "Archived",
};
