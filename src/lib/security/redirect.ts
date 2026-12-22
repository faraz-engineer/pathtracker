/**
 * Validates post-authentication redirect paths so open redirects
 * (e.g. //evil.com, https://evil.com, /\evil.com) are strictly rejected.
 */
export function sanitizeRedirectPath(candidate: string | null | undefined, fallback = "/"): string {
  if (!candidate) {
    return fallback;
  }

  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/")) {
    return fallback;
  }

  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  // Reject any control characters or encoded scheme attempts
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "https://pathtracker.local");
    if (parsed.origin !== "https://pathtracker.local") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
