import { z } from "zod";

/**
 * Shared validation primitives reused across PathTracker feature forms.
 */
export const nonEmptyTextSchema = z.string().trim().min(1, "This field is required.");

export const optionalUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid URL starting with https:// or http://")
  .or(z.literal(""));
