export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

/**
 * Builds strict HTTP security headers for PathTracker.
 * Keeps Next.js + next-themes + Recharts working without unsafe third-party origins.
 */
export function buildSecurityHeaders(options: {
  isDev: boolean;
  supabaseUrl?: string;
}): SecurityHeaderEntry[] {
  const connectSources = ["'self'", "https://*.supabase.co", "wss://*.supabase.co"];

  if (options.supabaseUrl) {
    try {
      const parsed = new URL(options.supabaseUrl);
      connectSources.push(parsed.origin);
      const wsOrigin = parsed.origin.replace(/^http/, "ws");
      connectSources.push(wsOrigin);
    } catch {
      // Ignore malformed env override; static wildcard remains.
    }
  }

  const cspDirectives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${options.isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://*.supabase.co",
    "font-src 'self' data:",
    `connect-src ${Array.from(new Set(connectSources)).join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com",
    "frame-ancestors 'none'",
    ...(options.isDev ? [] : ["upgrade-insecure-requests"]),
  ];

  return [
    {
      key: "Content-Security-Policy",
      value: cspDirectives.join("; "),
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin-allow-popups",
    },
  ];
}
