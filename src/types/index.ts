export type CareerTrack = "pakistan_mto" | "international_graduate";

export type ReadinessStatus = "on_track" | "needs_attention" | "at_risk" | "completed";

export type ApplicationStage = "saved" | "applied" | "test" | "interview" | "offer" | "rejected";

export type PracticeType =
  | "dsa_coding"
  | "mto_aptitude"
  | "sql_db"
  | "system_design"
  | "interview_mock"
  | "english_ielts"
  | "erp_sap";

export type SkillCategory =
  "cs_core" | "enterprise_it" | "industrial_ot" | "mto_leadership" | "international_readiness";

export type CertificationStatus = "planned" | "in_progress" | "completed" | "expired";

export type DocumentType =
  | "cv"
  | "transcript"
  | "certificate"
  | "apprenticeship_letter"
  | "passport_visa"
  | "cover_letter"
  | "other";

export type ReminderStatus = "pending" | "sent" | "dismissed" | "completed";

export const PATHTRACKER_TABLES = [
  "profiles",
  "milestones",
  "tasks",
  "companies",
  "job_postings",
  "applications",
  "skills",
  "certifications",
  "documents",
  "cgpa_semesters",
  "apprenticeship_logs",
  "practice_logs",
  "reminders",
  "international_readiness",
  "careers_page_monitors",
] as const;

export type PathTrackerTable = (typeof PATHTRACKER_TABLES)[number];
