import crypto from "node:crypto";
import { assertSafeExternalUrl, type DnsLookupFn } from "@/features/monitors/ssrf";
import type { CareersMonitorItem, MonitorStatus } from "@/features/monitors/types";

export const MONITOR_USER_AGENT =
  "PathTrackerCareersMonitor/1.0 (+https://pathtracker.local; respectful-change-detector)";
export const MAX_RESPONSE_BYTES = 512 * 1024; // 512 KB cap
export const MAX_ROBOTS_BYTES = 64 * 1024; // 64 KB cap
export const FETCH_TIMEOUT_MS = 10_000;
export const MAX_REDIRECT_HOPS = 3;

/**
 * Enforces that a monitor runs at most once per configured interval (12h or 24h).
 */
export function isMonitorDue(
  monitor: Pick<CareersMonitorItem, "enabled" | "check_interval_hours" | "last_checked_at">,
  now: Date = new Date()
): boolean {
  if (!monitor.enabled) return false;
  if (!monitor.last_checked_at) return true;

  const lastCheckedMs = Date.parse(monitor.last_checked_at);
  if (Number.isNaN(lastCheckedMs)) return true;

  const intervalMs = monitor.check_interval_hours * 60 * 60 * 1000;
  // 5-minute grace window so a twice-daily cron slightly early doesn't skip a slot.
  return now.getTime() - lastCheckedMs >= intervalMs - 5 * 60 * 1000;
}

/**
 * Evaluates robots.txt rules for our User-Agent and the generic `*` User-Agent.
 * Longest matching path rule wins; Allow wins ties with Disallow.
 */
export function isPathAllowedByRobotsTxt(robotsTxt: string, pathname: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  const targetPath = pathname || "/";

  type AgentBlock = { agents: string[]; rules: Array<{ allow: boolean; path: string }> };
  const blocks: AgentBlock[] = [];
  let current: AgentBlock | null = null;

  for (const rawLine of lines) {
    const commentStripped = rawLine.split("#")[0]?.trim() ?? "";
    if (!commentStripped) continue;

    const colonIndex = commentStripped.indexOf(":");
    if (colonIndex === -1) continue;

    const field = commentStripped.slice(0, colonIndex).trim().toLowerCase();
    const value = commentStripped.slice(colonIndex + 1).trim();

    if (field === "user-agent") {
      if (!current || current.rules.length > 0) {
        current = { agents: [value.toLowerCase()], rules: [] };
        blocks.push(current);
      } else {
        current.agents.push(value.toLowerCase());
      }
    } else if ((field === "disallow" || field === "allow") && current) {
      current.rules.push({ allow: field === "allow", path: value });
    }
  }

  const specificBlocks = blocks.filter((b) =>
    b.agents.some((a) => a === "pathtrackercareersmonitor")
  );
  const applicableBlocks =
    specificBlocks.length > 0
      ? specificBlocks
      : blocks.filter((b) => b.agents.some((a) => a === "*"));

  if (applicableBlocks.length === 0) return true;

  let bestLength = -1;
  let bestAllowed = true;

  for (const block of applicableBlocks) {
    for (const rule of block.rules) {
      if (rule.path === "") {
        // Empty Disallow: means allow all
        continue;
      }
      if (targetPath.startsWith(rule.path)) {
        if (rule.path.length > bestLength) {
          bestLength = rule.path.length;
          bestAllowed = rule.allow;
        } else if (rule.path.length === bestLength && rule.allow) {
          bestAllowed = true;
        }
      }
    }
  }

  return bestAllowed;
}

/**
 * Strips scripts, styles, comments, and HTML markup to produce deterministic visible text.
 */
export function extractVisibleText(html: string): string {
  const withoutBlocks = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");

  const withoutTags = withoutBlocks.replace(/<[^>]+>/g, " ");

  const decoded = withoutTags
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");

  return decoded.replace(/\s+/g, " ").trim();
}

/**
 * Computes a SHA-256 hex digest of normalized visible text.
 */
export function computeTextHash(visibleText: string): string {
  return crypto.createHash("sha256").update(visibleText, "utf8").digest("hex");
}

export interface ChangeDetectionOutcome {
  hash: string;
  snapshot: string;
  changed: boolean;
  isBaseline: boolean;
}

/**
 * Compares the newly extracted visible text against the previous hash.
 * The first baseline check stores the hash without firing a change alert.
 */
export function detectPageChange(
  previousHash: string | null,
  visibleText: string
): ChangeDetectionOutcome {
  const hash = computeTextHash(visibleText);
  const snapshot = visibleText.slice(0, 1200);

  if (!previousHash) {
    return {
      hash,
      snapshot,
      changed: false,
      isBaseline: true,
    };
  }

  return {
    hash,
    snapshot,
    changed: previousHash !== hash,
    isBaseline: false,
  };
}

async function readLimitedText(
  response: Response,
  maxBytes: number
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const contentLength = response.headers.get("content-length");
  if (contentLength) {
    const declared = Number(contentLength);
    if (!Number.isNaN(declared) && declared > maxBytes) {
      return {
        ok: false,
        error: `Response exceeded the ${Math.round(maxBytes / 1024)} KB size limit.`,
      };
    }
  }

  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      return {
        ok: false,
        error: `Response exceeded the ${Math.round(maxBytes / 1024)} KB size limit.`,
      };
    }
    return { ok: true, text };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return {
          ok: false,
          error: `Response exceeded the ${Math.round(maxBytes / 1024)} KB size limit.`,
        };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, error: "Interrupted while reading response body." };
  }

  return {
    ok: true,
    text: Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8"),
  };
}

async function fetchWithSafeRedirects(
  initialUrl: string,
  fetchFn: typeof fetch,
  lookupFn?: DnsLookupFn,
  maxBytes: number = MAX_RESPONSE_BYTES
): Promise<
  | { ok: true; response: Response; finalUrl: URL }
  | { ok: false; status: MonitorStatus; httpStatus: number | null; error: string }
> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
    const safeCheck = await assertSafeExternalUrl(currentUrl, lookupFn);
    if (!safeCheck.ok) {
      return { ok: false, status: "error", httpStatus: null, error: safeCheck.error };
    }

    let response: Response;
    try {
      response = await fetchFn(safeCheck.url.toString(), {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          "User-Agent": MONITOR_USER_AGENT,
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
        },
      });
    } catch {
      return {
        ok: false,
        status: "error",
        httpStatus: null,
        error: "Request timed out or failed to connect.",
      };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        return {
          ok: false,
          status: "error",
          httpStatus: response.status,
          error: "Redirect response missing Location header.",
        };
      }
      currentUrl = new URL(location, safeCheck.url).toString();
      continue;
    }

    if (response.status === 401 || response.status === 403 || response.status === 429) {
      return {
        ok: false,
        status: "blocked_auth",
        httpStatus: response.status,
        error: `Access protected or rate-limited (HTTP ${response.status}). Stopped respectfully.`,
      };
    }

    if (response.headers.get("cf-mitigated")) {
      return {
        ok: false,
        status: "blocked_auth",
        httpStatus: response.status,
        error: "Bot protection challenge detected. Stopped respectfully without bypassing.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: "error",
        httpStatus: response.status,
        error: `Server returned HTTP ${response.status}.`,
      };
    }

    const contentLength = response.headers.get("content-length");
    if (contentLength && Number(contentLength) > maxBytes) {
      return {
        ok: false,
        status: "error",
        httpStatus: response.status,
        error: `Response exceeded the ${Math.round(maxBytes / 1024)} KB size limit.`,
      };
    }

    return { ok: true, response, finalUrl: safeCheck.url };
  }

  return {
    ok: false,
    status: "error",
    httpStatus: null,
    error: "Too many redirects.",
  };
}

export interface MonitorCheckResult {
  status: MonitorStatus;
  changed: boolean;
  httpStatus: number | null;
  hash: string | null;
  snapshot: string;
  error: string;
}

/**
 * Respectfully checks a single careers page URL:
 * 1. Validates against SSRF (http/https, no private/local IPs, DNS check)
 * 2. Checks robots.txt for the target path
 * 3. Fetches with clear User-Agent, timeout, and size cap (no login/protection bypass)
 * 4. Hashes visible text to detect changes
 */
export async function checkCareersPage(
  monitor: Pick<CareersMonitorItem, "careers_url" | "last_hash" | "last_snapshot">,
  deps?: { fetchFn?: typeof fetch; lookupFn?: DnsLookupFn }
): Promise<MonitorCheckResult> {
  const fetchFn = deps?.fetchFn ?? fetch;
  const lookupFn = deps?.lookupFn;

  const urlCheck = await assertSafeExternalUrl(monitor.careers_url, lookupFn);
  if (!urlCheck.ok) {
    return {
      status: "error",
      changed: false,
      httpStatus: null,
      hash: monitor.last_hash,
      snapshot: monitor.last_snapshot,
      error: urlCheck.error,
    };
  }

  // Respectful robots.txt check
  try {
    const robotsUrl = new URL("/robots.txt", urlCheck.url.origin).toString();
    const robotsRes = await fetchFn(robotsUrl, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(5_000),
      headers: {
        "User-Agent": MONITOR_USER_AGENT,
        Accept: "text/plain",
      },
    });

    if (robotsRes.ok) {
      const robotsBody = await readLimitedText(robotsRes, MAX_ROBOTS_BYTES);
      if (robotsBody.ok && !isPathAllowedByRobotsTxt(robotsBody.text, urlCheck.url.pathname)) {
        return {
          status: "blocked_robots",
          changed: false,
          httpStatus: null,
          hash: monitor.last_hash,
          snapshot: monitor.last_snapshot,
          error: "Disallowed by site robots.txt.",
        };
      }
    }
  } catch {
    // If robots.txt cannot be reached within 5s, proceed cautiously to main fetch (which also enforces SSRF/timeouts).
  }

  const fetched = await fetchWithSafeRedirects(
    urlCheck.url.toString(),
    fetchFn,
    lookupFn,
    MAX_RESPONSE_BYTES
  );
  if (!fetched.ok) {
    return {
      status: fetched.status,
      changed: false,
      httpStatus: fetched.httpStatus,
      hash: monitor.last_hash,
      snapshot: monitor.last_snapshot,
      error: fetched.error,
    };
  }

  const bodyResult = await readLimitedText(fetched.response, MAX_RESPONSE_BYTES);
  if (!bodyResult.ok) {
    return {
      status: "error",
      changed: false,
      httpStatus: fetched.response.status,
      hash: monitor.last_hash,
      snapshot: monitor.last_snapshot,
      error: bodyResult.error,
    };
  }

  const visibleText = extractVisibleText(bodyResult.text);
  if (!visibleText) {
    return {
      status: "error",
      changed: false,
      httpStatus: fetched.response.status,
      hash: monitor.last_hash,
      snapshot: monitor.last_snapshot,
      error: "No readable text found on page (may require JavaScript rendering or login).",
    };
  }

  const detection = detectPageChange(monitor.last_hash, visibleText);

  return {
    status: detection.changed ? "changed" : "unchanged",
    changed: detection.changed,
    httpStatus: fetched.response.status,
    hash: detection.hash,
    snapshot: detection.snapshot,
    error: "",
  };
}
