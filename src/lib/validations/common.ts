import { z } from "zod";

const ZERO_WIDTH_PATTERN = /[\u200B-\u200D\uFEFF]/g;
const SINGLE_LINE_CONTROL_PATTERN = /[\u0000-\u001F\u007F]/g;
const MULTI_LINE_CONTROL_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Normalizes and sanitizes untrusted text by stripping control characters,
 * zero-width characters, and surrounding whitespace.
 */
export function sanitizeText(value: string, options: { multiline?: boolean } = {}): string {
  const withoutZeroWidth = value.replace(ZERO_WIDTH_PATTERN, "");
  const cleaned = options.multiline
    ? withoutZeroWidth.replace(/\r\n/g, "\n").replace(MULTI_LINE_CONTROL_PATTERN, "")
    : withoutZeroWidth.replace(SINGLE_LINE_CONTROL_PATTERN, " ").replace(/\s+/g, " ");

  return cleaned.trim();
}

export function safeTextSchema(options: {
  min?: number;
  max: number;
  multiline?: boolean;
  label?: string;
}) {
  const min = options.min ?? 1;
  const label = options.label ?? "This field";

  return z
    .string()
    .transform((val) => sanitizeText(val, { multiline: options.multiline }))
    .pipe(
      z
        .string()
        .min(
          min,
          min === 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`
        )
        .max(options.max, `${label} must be at most ${options.max} characters.`)
    );
}

export function optionalSafeTextSchema(options: {
  max: number;
  multiline?: boolean;
  label?: string;
}) {
  const label = options.label ?? "This field";
  return z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => (val == null ? "" : sanitizeText(val, { multiline: options.multiline })))
    .pipe(z.string().max(options.max, `${label} must be at most ${options.max} characters.`));
}

function optionalNormalizedString(
  normalize: (raw: string) => string,
  validate: (val: string) => boolean,
  errorMessage: string
) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined) return null;
      const cleaned = normalize(val);
      return cleaned === "" ? null : cleaned;
    })
    .refine((val) => val === null || validate(val), {
      message: errorMessage,
    });
}

function isValidHttpUrl(raw: string): boolean {
  if (raw.length > 2048 || /[\u0000-\u001F\u007F]/.test(raw)) {
    return false;
  }

  try {
    const parsed = new URL(raw);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") && parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

export const httpUrlSchema = z
  .string()
  .transform((val) => sanitizeText(val))
  .refine(isValidHttpUrl, {
    message: "Please enter a valid URL starting with http:// or https://.",
  });

export const optionalHttpUrlSchema = optionalNormalizedString(
  (raw) => sanitizeText(raw),
  isValidHttpUrl,
  "Please enter a valid URL starting with http:// or https://."
);

export const uuidSchema = z.string().uuid("Invalid identifier format.");

export const optionalUuidSchema = optionalNormalizedString(
  (raw) => raw.trim(),
  (val) => uuidSchema.safeParse(val).success,
  "Invalid identifier format."
);

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().startsWith(value);
}

export const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, { message: "Please provide a valid date (YYYY-MM-DD)." });

export const optionalIsoDateSchema = optionalNormalizedString(
  (raw) => raw.trim(),
  isValidIsoDate,
  "Please provide a valid date (YYYY-MM-DD)."
);

export const isoDateTimeSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid ISO timestamp.",
  });

// Legacy alias kept for compatibility across existing references.
export const nonEmptyTextSchema = safeTextSchema({ min: 1, max: 500 });
export const optionalUrlSchema = optionalHttpUrlSchema;
