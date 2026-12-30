import { describe, expect, it } from "vitest";
import {
  assertSafeExternalUrl,
  isPrivateOrLocalIp,
  validateExternalHttpUrl,
} from "@/features/monitors/ssrf";
import {
  checkCareersPage,
  detectPageChange,
  extractVisibleText,
  isMonitorDue,
  isPathAllowedByRobotsTxt,
  MAX_RESPONSE_BYTES,
  MONITOR_USER_AGENT,
} from "@/features/monitors/checker";

const publicDns = async () => [{ address: "93.184.216.34", family: 4 }];

describe("Careers Monitor SSRF Protection", () => {
  it("allows valid public http and https URLs", async () => {
    expect(validateExternalHttpUrl("https://www.ffc.com.pk/careers/").ok).toBe(true);
    expect(validateExternalHttpUrl("http://careers.example.com/jobs").ok).toBe(true);

    const safe = await assertSafeExternalUrl("https://www.ffc.com.pk/careers/", publicDns);
    expect(safe.ok).toBe(true);
  });

  it("blocks non-http schemes, credentials, and non-standard ports", () => {
    expect(validateExternalHttpUrl("file:///etc/passwd").ok).toBe(false);
    expect(validateExternalHttpUrl("ftp://example.com/careers").ok).toBe(false);
    expect(validateExternalHttpUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateExternalHttpUrl("https://user:pass@example.com/careers").ok).toBe(false);
    expect(validateExternalHttpUrl("https://example.com:8443/careers").ok).toBe(false);
  });

  it("blocks localhost, internal hostnames, and private/local IPv4 & IPv6 ranges", () => {
    const blockedUrls = [
      "http://localhost/admin",
      "http://localhost:80/test",
      "http://service.internal/jobs",
      "http://printer.local/status",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://intranet/careers",
      "http://127.0.0.1/careers",
      "http://10.0.0.5/careers",
      "http://172.16.4.10/careers",
      "http://192.168.1.1/careers",
      "http://169.254.169.254/latest/meta-data/",
      "http://100.64.0.1/careers",
      "http://0.0.0.0/careers",
      "http://[::1]/careers",
      "http://[fe80::1]/careers",
      "http://[fc00::1]/careers",
      "http://[::ffff:127.0.0.1]/careers",
    ];

    for (const url of blockedUrls) {
      expect(validateExternalHttpUrl(url).ok, `Expected ${url} to be blocked`).toBe(false);
    }

    expect(isPrivateOrLocalIp("::ffff:7f00:1")).toBe(true);
    expect(isPrivateOrLocalIp("::ffff:169.254.169.254")).toBe(true);
    expect(isPrivateOrLocalIp("93.184.216.34")).toBe(false);
  });

  it("blocks hostnames whose DNS resolves to private or metadata IPs", async () => {
    const rebindResult = await assertSafeExternalUrl(
      "https://rebind.example.com/careers",
      async () => [{ address: "169.254.169.254", family: 4 }]
    );
    expect(rebindResult.ok).toBe(false);

    const loopbackV6Result = await assertSafeExternalUrl(
      "https://v6-rebind.example.com/careers",
      async () => [{ address: "::1", family: 6 }]
    );
    expect(loopbackV6Result.ok).toBe(false);
  });
});

describe("Careers Monitor Change Detection & Respectful Fetching", () => {
  it("enforces 12h/24h cadence via isMonitorDue", () => {
    const now = new Date("2026-12-30T12:00:00Z");

    expect(
      isMonitorDue({ enabled: false, check_interval_hours: 12, last_checked_at: null }, now)
    ).toBe(false);
    expect(
      isMonitorDue({ enabled: true, check_interval_hours: 12, last_checked_at: null }, now)
    ).toBe(true);
    expect(
      isMonitorDue(
        { enabled: true, check_interval_hours: 12, last_checked_at: "2026-12-30T08:00:00Z" },
        now
      )
    ).toBe(false);
    expect(
      isMonitorDue(
        { enabled: true, check_interval_hours: 12, last_checked_at: "2026-12-29T23:00:00Z" },
        now
      )
    ).toBe(true);
  });

  it("respects robots.txt disallow and allow rules", () => {
    const robots = ["User-agent: *", "Disallow: /careers", "Allow: /careers/public"].join("\n");

    expect(isPathAllowedByRobotsTxt(robots, "/careers/mto")).toBe(false);
    expect(isPathAllowedByRobotsTxt(robots, "/careers/public/mto")).toBe(true);
    expect(isPathAllowedByRobotsTxt(robots, "/about")).toBe(true);
  });

  it("extracts visible text and detects baseline vs changed content", () => {
    const htmlA = `
      <html>
        <head><style>.x{color:red}</style><script>var secret = 1;</script></head>
        <body>
          <!-- comment -->
          <h1>FFC Careers</h1>
          <p>No active MTO openings right now.</p>
        </body>
      </html>
    `;
    const htmlSameVisible = `
      <html>
        <head><script>var analyticsNonce = 999;</script></head>
        <body><h1>FFC Careers</h1><p>No active MTO openings right now.</p></body>
      </html>
    `;
    const htmlChanged = `
      <html>
        <body><h1>FFC Careers</h1><p>Management Trainee Officer (IT) 2027 Now Open!</p></body>
      </html>
    `;

    const textA = extractVisibleText(htmlA);
    expect(textA).toBe("FFC Careers No active MTO openings right now.");

    const baseline = detectPageChange(null, textA);
    expect(baseline.isBaseline).toBe(true);
    expect(baseline.changed).toBe(false);

    const same = detectPageChange(baseline.hash, extractVisibleText(htmlSameVisible));
    expect(same.isBaseline).toBe(false);
    expect(same.changed).toBe(false);

    const changed = detectPageChange(baseline.hash, extractVisibleText(htmlChanged));
    expect(changed.changed).toBe(true);
    expect(changed.snapshot).toContain("Management Trainee Officer (IT) 2027 Now Open!");
  });

  it("sends clear User-Agent, honors robots.txt, blocks oversized bodies, and stops on 403/redirect SSRF", async () => {
    let seenUserAgent = "";

    const robotsBlocked = await checkCareersPage(
      { careers_url: "https://example.com/private-careers", last_hash: null, last_snapshot: "" },
      {
        lookupFn: publicDns,
        fetchFn: async (input, init) => {
          seenUserAgent = new Headers(init?.headers).get("User-Agent") ?? "";
          if (String(input).endsWith("/robots.txt")) {
            return new Response("User-agent: *\nDisallow: /private-careers", { status: 200 });
          }
          return new Response("Should not fetch", { status: 200 });
        },
      }
    );
    expect(seenUserAgent).toBe(MONITOR_USER_AGENT);
    expect(robotsBlocked.status).toBe("blocked_robots");

    const authBlocked = await checkCareersPage(
      { careers_url: "https://example.com/careers", last_hash: null, last_snapshot: "" },
      {
        lookupFn: publicDns,
        fetchFn: async (input) => {
          if (String(input).endsWith("/robots.txt")) return new Response("", { status: 404 });
          return new Response("Forbidden", { status: 403 });
        },
      }
    );
    expect(authBlocked.status).toBe("blocked_auth");

    const oversized = await checkCareersPage(
      { careers_url: "https://example.com/careers", last_hash: null, last_snapshot: "" },
      {
        lookupFn: publicDns,
        fetchFn: async (input) => {
          if (String(input).endsWith("/robots.txt")) return new Response("", { status: 404 });
          return new Response("x".repeat(MAX_RESPONSE_BYTES + 100), {
            status: 200,
            headers: { "content-length": String(MAX_RESPONSE_BYTES + 100) },
          });
        },
      }
    );
    expect(oversized.status).toBe("error");
    expect(oversized.error).toContain("size limit");

    const ssrfRedirect = await checkCareersPage(
      { careers_url: "https://example.com/careers", last_hash: null, last_snapshot: "" },
      {
        lookupFn: publicDns,
        fetchFn: async (input) => {
          if (String(input).endsWith("/robots.txt")) return new Response("", { status: 404 });
          return new Response(null, {
            status: 302,
            headers: { location: "http://127.0.0.1/internal" },
          });
        },
      }
    );
    expect(ssrfRedirect.status).toBe("error");
    expect(ssrfRedirect.error).toContain("blocked");
  });
});
