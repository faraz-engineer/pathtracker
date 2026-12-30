import { z } from "zod";
import {
  isoDateSchema,
  isoDateTimeSchema,
  optionalHttpUrlSchema,
  optionalIsoDateSchema,
  optionalSafeTextSchema,
  optionalUuidSchema,
  safeTextSchema,
  uuidSchema,
} from "@/lib/validations/common";

// ---------------------------------------------------------------------------
// Auth Schemas
// ---------------------------------------------------------------------------
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please enter a valid email address.")
  .max(254, "Email address is too long.");

export const signInSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password must be at most 128 characters."),
});

export const signUpSchema = z.object({
  fullName: safeTextSchema({ min: 2, max: 120, label: "Full name" }),
  email: emailSchema,
  password: z
    .string()
    .min(10, "Password must be at least 10 characters.")
    .max(128, "Password must be at most 128 characters.")
    .refine((val) => /[a-z]/.test(val) && /[A-Z]/.test(val) && /\d/.test(val), {
      message: "Password must include uppercase, lowercase, and at least one number.",
    }),
});

// ---------------------------------------------------------------------------
// Domain Entity Schemas (Mirror Postgres constraints & sanitize inputs)
// ---------------------------------------------------------------------------
export const profileSchema = z.object({
  fullName: safeTextSchema({ min: 1, max: 120, label: "Full name" }),
  university: optionalSafeTextSchema({ max: 160, label: "University" }),
  degreeProgram: safeTextSchema({ min: 1, max: 120, label: "Degree program" }),
  graduationDate: isoDateSchema,
  currentSemester: z.coerce.number().int().min(1).max(12),
  apprenticeshipCompany: optionalSafeTextSchema({ max: 160, label: "Apprenticeship company" }),
  apprenticeshipUnit: optionalSafeTextSchema({ max: 120, label: "Apprenticeship unit" }),
  targetCgpa: z.coerce.number().min(0).max(4),
});

export const milestoneSchema = z.object({
  title: safeTextSchema({ min: 1, max: 200, label: "Milestone title" }),
  description: optionalSafeTextSchema({ max: 2000, multiline: true, label: "Description" }),
  track: z.enum(["pakistan_mto", "international_graduate", "academics", "apprenticeship"]),
  category: z.enum(["academics", "industrial_it", "projects", "mto_prep", "international"]),
  horizon: safeTextSchema({ min: 1, max: 40, label: "Horizon" }),
  status: z.enum(["planned", "in_progress", "completed"]),
  dueDate: optionalIsoDateSchema,
  sortOrder: z.coerce.number().int().min(0).max(10000).default(0),
});

export const taskSchema = z.object({
  milestoneId: optionalUuidSchema,
  title: safeTextSchema({ min: 1, max: 200, label: "Task title" }),
  track: z.enum(["ffc_plant", "bs_cs", "mto_prep", "international"]),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  status: z.enum(["todo", "in_progress", "done"]).default("todo"),
  dueDate: optionalIsoDateSchema,
  isTodayFocus: z.boolean().default(false),
});

export const companySchema = z.object({
  name: safeTextSchema({ min: 1, max: 160, label: "Company name" }),
  track: z.enum(["pakistan_mto", "international_graduate"]),
  country: safeTextSchema({ min: 1, max: 80, label: "Country" }),
  sector: optionalSafeTextSchema({ max: 120, label: "Sector" }),
  eligibilityNotes: optionalSafeTextSchema({
    max: 4000,
    multiline: true,
    label: "Eligibility notes",
  }),
  cgpaRequirement: z
    .union([z.coerce.number().min(0).max(4), z.null()])
    .optional()
    .default(null),
  ageLimit: z
    .union([z.coerce.number().int().min(16).max(65), z.null()])
    .optional()
    .default(null),
  typicalHiringMonths: optionalSafeTextSchema({ max: 160, label: "Typical hiring months" }),
  hiringMonths: z.array(z.coerce.number().int().min(1).max(12)).max(12).default([]),
  testPattern: optionalSafeTextSchema({ max: 2000, multiline: true, label: "Test pattern" }),
  notes: optionalSafeTextSchema({ max: 4000, multiline: true, label: "Personal notes" }),
  careersPageUrl: optionalHttpUrlSchema,
  priority: z.coerce.number().int().min(1).max(5).default(2),
});

export const jobPostingSchema = z.object({
  companyId: optionalUuidSchema,
  company: safeTextSchema({ min: 1, max: 160, label: "Company" }),
  title: safeTextSchema({ min: 1, max: 200, label: "Job title" }),
  url: optionalHttpUrlSchema,
  location: optionalSafeTextSchema({ max: 160, label: "Location" }),
  country: safeTextSchema({ min: 1, max: 80, label: "Country" }),
  category: z.enum([
    "mto",
    "graduate_trainee",
    "it_officer",
    "other",
    "pakistan_mto",
    "international_graduate",
    "internship",
    "graduate_scheme",
  ]),
  deadline: optionalIsoDateSchema,
  status: z.enum(["watching", "open", "applied", "closed", "archived"]).default("open"),
  notes: optionalSafeTextSchema({ max: 4000, multiline: true, label: "Notes" }),
});

export const applicationSchema = z.object({
  jobPostingId: uuidSchema,
  stage: z.enum(["saved", "applied", "test", "interview", "offer", "rejected"]).default("saved"),
  appliedAt: optionalIsoDateSchema,
  nextStep: optionalSafeTextSchema({ max: 300, label: "Next step" }),
  notes: optionalSafeTextSchema({ max: 4000, multiline: true, label: "Notes" }),
});

export const applicationDetailSchema = z.object({
  stage: z.enum(["saved", "applied", "test", "interview", "offer", "rejected"]),
  appliedAt: optionalIsoDateSchema,
  interviewDate: optionalIsoDateSchema,
  testDate: optionalIsoDateSchema,
  contactPerson: optionalSafeTextSchema({ max: 160, label: "Contact person" }),
  documentsUsed: z
    .array(safeTextSchema({ min: 1, max: 120, label: "Document" }))
    .max(20, "You can attach up to 20 documents.")
    .default([]),
  nextStep: optionalSafeTextSchema({ max: 300, label: "Next step" }),
  notes: optionalSafeTextSchema({ max: 4000, multiline: true, label: "Notes" }),
});

export const telegramSettingsSchema = z.object({
  telegramChatId: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined) return null;
      const trimmed = val.trim();
      return trimmed === "" ? null : trimmed;
    })
    .refine((val) => val === null || /^[-\w]{3,64}$/.test(val), {
      message: "Enter a valid numeric Telegram Chat ID (e.g. 123456789).",
    }),
  telegramEnabled: z.boolean().default(false),
});

export const skillSchema = z.object({
  name: safeTextSchema({ min: 1, max: 120, label: "Skill name" }),
  category: z.enum([
    "cs_core",
    "enterprise_it",
    "industrial_ot",
    "mto_leadership",
    "international_readiness",
  ]),
  targetLevel: z.coerce.number().int().min(1).max(5),
  progress: z.coerce.number().int().min(0).max(100),
  evidenceUrl: optionalHttpUrlSchema,
});

export const certificationSchema = z.object({
  name: safeTextSchema({ min: 1, max: 180, label: "Certification name" }),
  provider: safeTextSchema({ min: 1, max: 120, label: "Provider" }),
  status: z.enum(["planned", "in_progress", "completed", "expired"]).default("planned"),
  targetDate: optionalIsoDateSchema,
  cost: z.coerce.number().min(0).max(1000000).default(0),
  currency: z.enum(["PKR", "USD", "AED", "SAR", "QAR", "EUR", "TRY", "CNY"]).default("USD"),
  credentialUrl: optionalHttpUrlSchema,
});

export const documentMetadataSchema = z.object({
  title: safeTextSchema({ min: 1, max: 180, label: "Document title" }),
  docType: z.enum([
    "cv",
    "transcript",
    "certificate",
    "apprenticeship_letter",
    "passport_visa",
    "cover_letter",
    "other",
  ]),
  fileName: safeTextSchema({ min: 1, max: 255, label: "File name" }),
  mimeType: safeTextSchema({ min: 1, max: 120, label: "MIME type" }).default("application/pdf"),
  sizeBytes: z.coerce
    .number()
    .int()
    .min(0)
    .max(10 * 1024 * 1024)
    .default(0),
  storagePath: optionalSafeTextSchema({ max: 512, label: "Storage path" }),
  externalUrl: optionalHttpUrlSchema,
  versionLabel: safeTextSchema({ min: 1, max: 40, label: "Version label" }).default("v1.0"),
  notes: optionalSafeTextSchema({ max: 1000, multiline: true, label: "Notes" }),
});

export const internationalCountrySchema = z.object({
  country: z.enum(["UAE", "Qatar", "Saudi Arabia", "Turkey", "China"]),
  visaNotes: optionalSafeTextSchema({ max: 2000, multiline: true, label: "Visa notes" }),
  languageToLearn: optionalSafeTextSchema({ max: 200, label: "Language to learn" }),
  relevantCertifications: z
    .array(safeTextSchema({ min: 1, max: 120, label: "Certification" }))
    .max(20)
    .default([]),
  checklist: z
    .array(
      z.object({
        id: safeTextSchema({ min: 1, max: 60, label: "Checklist item id" }),
        label: safeTextSchema({ min: 1, max: 200, label: "Checklist item" }),
        done: z.boolean(),
      })
    )
    .max(30)
    .default([]),
  notes: optionalSafeTextSchema({ max: 2000, multiline: true, label: "Notes" }),
});

export const cgpaSemesterSchema = z.object({
  semester: safeTextSchema({ min: 1, max: 40, label: "Semester" }),
  semesterNumber: z
    .union([z.coerce.number().int().min(1).max(12), z.null()])
    .optional()
    .default(null),
  gpa: z.coerce.number().min(0).max(4),
  creditHours: z.coerce.number().gt(0).max(30),
});

export const apprenticeshipLogSchema = z.object({
  date: isoDateSchema,
  title: safeTextSchema({ min: 1, max: 200, label: "Title" }),
  description: safeTextSchema({ min: 1, max: 4000, multiline: true, label: "Description" }),
  skillsUsed: z
    .array(safeTextSchema({ min: 1, max: 60, label: "Skill" }))
    .max(20, "You can attach up to 20 skills per log.")
    .default([]),
  impact: optionalSafeTextSchema({ max: 2000, multiline: true, label: "Impact" }),
  plantUnit: safeTextSchema({ min: 1, max: 120, label: "Plant unit" }).default("FFC"),
  hours: z.coerce.number().gt(0).max(24).default(8),
});

export const practiceLogSchema = z.object({
  type: z.enum([
    "dsa_coding",
    "mto_aptitude",
    "sql_db",
    "system_design",
    "interview_mock",
    "english_ielts",
    "erp_sap",
  ]),
  minutes: z.coerce.number().int().min(1).max(1440),
  score: z
    .union([z.coerce.number().min(0).max(100), z.null()])
    .optional()
    .default(null),
  date: isoDateSchema,
  notes: optionalSafeTextSchema({ max: 1000, multiline: true, label: "Notes" }),
});

export const reminderSchema = z.object({
  title: safeTextSchema({ min: 1, max: 200, label: "Reminder title" }),
  remindAt: isoDateTimeSchema,
  status: z.enum(["pending", "sent", "dismissed", "completed"]).default("pending"),
  milestoneId: optionalUuidSchema,
  applicationId: optionalUuidSchema,
  notes: optionalSafeTextSchema({ max: 1000, multiline: true, label: "Notes" }),
});

export const careersMonitorSchema = z.object({
  companyName: safeTextSchema({ min: 1, max: 160, label: "Company name" }),
  careersUrl: safeTextSchema({ min: 8, max: 2048, label: "Careers page URL" }).refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://." }
  ),
  checkIntervalHours: z.coerce
    .number()
    .int()
    .refine((val) => val === 12 || val === 24, {
      message: "Check frequency must be 12 hours (twice daily) or 24 hours (once daily).",
    })
    .default(12),
  enabled: z.boolean().default(true),
});

export type ValidationOutcome<T> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors: Record<string, string> };

/**
 * Validates unknown input against a Zod schema on the server and returns structured errors.
 */
export function validateServerInput<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown
): ValidationOutcome<z.infer<T>> {
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }

  const firstMessage = parsed.error.issues[0]?.message ?? "Invalid input provided.";
  return {
    ok: false,
    error: firstMessage,
    fieldErrors,
  };
}
