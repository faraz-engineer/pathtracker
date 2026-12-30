import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  apprenticeshipLogSchema,
  applicationSchema,
  certificationSchema,
  cgpaSemesterSchema,
  companySchema,
  documentMetadataSchema,
  jobPostingSchema,
  practiceLogSchema,
  profileSchema,
  signUpSchema,
  skillSchema,
  taskSchema,
  validateServerInput,
} from "@/lib/validations/entities";
import { sanitizeText } from "@/lib/validations/common";
import { SlidingWindowRateLimiter } from "@/lib/security/rate-limit";
import { sanitizeRedirectPath } from "@/lib/security/redirect";
import { buildSecurityHeaders } from "@/lib/security/headers";
import { GENERIC_SIGNIN_ERROR, mapSignInError, mapSignUpNotice } from "@/features/auth/errors";
import { createUserTask, type TasksDbClient } from "@/features/tasks/server-service";

const noopDb: TasksDbClient = {
  async listByUser() {
    return { data: [], error: null };
  },
  async insertForUser(row) {
    return { data: { id: "t-1", ...row }, error: null };
  },
};

describe("Server Zod Validation & Input Sanitization", () => {
  it("strips control characters and zero-width characters from text", () => {
    const dirty = "  FFC\u200B\u0000 Plant \t\n Shift  ";
    expect(sanitizeText(dirty)).toBe("FFC Plant Shift");
    expect(sanitizeText("Line 1\u0000\nLine 2", { multiline: true })).toBe("Line 1\nLine 2");
  });

  it("rejects non-http(s) URLs such as javascript:, data:, and ftp:", () => {
    const badUrls = [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "ftp://example.com/file.pdf",
      "not-a-url",
    ];

    for (const badUrl of badUrls) {
      const posting = validateServerInput(jobPostingSchema, {
        company: "FFC",
        title: "IT MTO",
        country: "Pakistan",
        category: "pakistan_mto",
        url: badUrl,
      });
      expect(posting.ok, `Expected ${badUrl} to be rejected`).toBe(false);

      const company = validateServerInput(companySchema, {
        name: "PARCO",
        track: "pakistan_mto",
        country: "Pakistan",
        careersPageUrl: badUrl,
      });
      expect(company.ok, `Expected ${badUrl} to be rejected`).toBe(false);
    }

    const valid = validateServerInput(jobPostingSchema, {
      company: "FFC",
      title: "IT Management Trainee Officer",
      country: "Pakistan",
      category: "pakistan_mto",
      url: "https://careers.ffc.com.pk/mto-2028",
    });
    expect(valid.ok).toBe(true);
  });

  it("rejects out-of-range numeric values, invalid UUIDs, oversized text, and invalid enums", () => {
    expect(
      validateServerInput(cgpaSemesterSchema, {
        semester: "Fall 2026",
        gpa: 4.5,
        creditHours: 18,
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(cgpaSemesterSchema, {
        semester: "Fall 2026",
        gpa: 3.6,
        creditHours: 0,
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(skillSchema, {
        name: "SAP PM",
        category: "industrial_ot",
        targetLevel: 7,
        progress: 120,
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(applicationSchema, {
        jobPostingId: "not-a-uuid",
        stage: "applied",
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(applicationSchema, {
        jobPostingId: "11111111-1111-4111-8111-111111111111",
        stage: "hired_instantly",
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(practiceLogSchema, {
        type: "dsa_coding",
        minutes: 2000,
        date: "2026-12-20",
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(certificationSchema, {
        name: "AWS SAA",
        provider: "Amazon",
        cost: -10,
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(apprenticeshipLogSchema, {
        date: "2026-13-40",
        title: "Shift",
        description: "Checked logs",
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(documentMetadataSchema, {
        title: "A".repeat(250),
        docType: "cv",
        fileName: "cv.pdf",
      }).ok
    ).toBe(false);

    expect(
      validateServerInput(profileSchema, {
        fullName: "Faraz",
        degreeProgram: "BS CS",
        graduationDate: "2028-12-20",
        currentSemester: 15,
        targetCgpa: 3.7,
      }).ok
    ).toBe(false);
  });

  it("rejects weak passwords and invalid task payloads on server actions/routes", async () => {
    const weakSignup = validateServerInput(signUpSchema, {
      fullName: "Faraz",
      email: "faraz@example.com",
      password: "password",
    });
    expect(weakSignup.ok).toBe(false);

    const invalidTask = await createUserTask(noopDb, "11111111-1111-4111-8111-111111111111", {
      title: "   ",
      track: "invalid_track",
    });
    expect(invalidTask.status).toBe(400);
    expect(invalidTask.error).toBeTruthy();

    const validTask = validateServerInput(taskSchema, {
      title: "  Review\u0000 SCADA alarms  ",
      track: "ffc_plant",
      priority: "high",
      status: "todo",
      isTodayFocus: true,
    });
    expect(validTask.ok).toBe(true);
    if (validTask.ok) {
      expect(validTask.data.title).toBe("Review SCADA alarms");
    }
  });
});

describe("Auth Security, Rate Limiting & Redirect Protection", () => {
  it("enforces sliding-window rate limiting on auth attempts", () => {
    const limiter = new SlidingWindowRateLimiter();
    const config = { windowMs: 60_000, maxRequests: 3 };
    const key = "auth:signin:203.0.113.10";

    expect(limiter.check(key, config, 1000).allowed).toBe(true);
    expect(limiter.check(key, config, 2000).allowed).toBe(true);
    expect(limiter.check(key, config, 3000).allowed).toBe(true);

    const blocked = limiter.check(key, config, 4000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Recovers after sliding window expires
    expect(limiter.check(key, config, 65_000).allowed).toBe(true);
  });

  it("masks auth errors so attackers cannot enumerate existing emails", () => {
    expect(mapSignInError()).toBe(GENERIC_SIGNIN_ERROR);
    expect(mapSignUpNotice()).not.toContain("already registered");
  });

  it("blocks open redirects in post-auth callbacks", () => {
    expect(sanitizeRedirectPath("/targets")).toBe("/targets");
    expect(sanitizeRedirectPath("/#focus")).toBe("/#focus");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/");
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/");
  });

  it("builds required HTTP security headers and never exposes service-role keys in src/", () => {
    const headers = buildSecurityHeaders({ isDev: false });
    const headerMap = new Map(headers.map((h) => [h.key, h.value]));

    expect(headerMap.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(headerMap.get("Content-Security-Policy")).toContain("object-src 'none'");
    expect(headerMap.get("X-Frame-Options")).toBe("DENY");
    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headerMap.get("Permissions-Policy")).toContain("camera=()");
    expect(headerMap.get("Strict-Transport-Security")).toContain("max-age=63072000");

    const srcRoot = path.resolve(__dirname, "../../src");
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(srcRoot);

    for (const file of files) {
      if (
        file.endsWith(path.join("app", "api", "cron", "reminders", "route.ts")) ||
        file.endsWith(path.join("app", "api", "cron", "careers-monitor", "route.ts"))
      ) {
        continue;
      }
      const content = fs.readFileSync(file, "utf8");
      expect(content, `Service-role key referenced in ${file}`).not.toContain(
        "SUPABASE_SERVICE_ROLE_KEY"
      );
    }
  });
});
