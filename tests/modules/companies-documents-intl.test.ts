import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INITIAL_COMPANIES_SEED } from "@/features/companies/types";
import { validateUploadFile } from "@/features/documents/validation";
import {
  INITIAL_INTERNATIONAL_SEED,
  INTERNATIONAL_COUNTRIES,
} from "@/features/international/types";
import {
  companySchema,
  documentMetadataSchema,
  internationalCountrySchema,
  validateServerInput,
} from "@/lib/validations/entities";

describe("Companies Module", () => {
  it("validates all seeded industrial MTO companies (FFC, Fatima Fertilizer, HUBCO, PARCO)", () => {
    const names = INITIAL_COMPANIES_SEED.map((c) => c.name);
    expect(names).toContain("Fauji Fertilizer Company (FFC)");
    expect(names).toContain("Fatima Fertilizer");
    expect(names).toContain("HUBCO");
    expect(names).toContain("PARCO");

    for (const company of INITIAL_COMPANIES_SEED) {
      const outcome = validateServerInput(companySchema, {
        name: company.name,
        track: company.track,
        country: company.country,
        sector: company.sector,
        eligibilityNotes: company.eligibility_notes,
        cgpaRequirement: company.cgpa_requirement,
        ageLimit: company.age_limit,
        typicalHiringMonths: company.typical_hiring_months,
        hiringMonths: company.hiring_months,
        testPattern: company.test_pattern,
        notes: company.notes,
        careersPageUrl: company.careers_page_url,
        priority: company.priority,
      });
      expect(outcome.ok).toBe(true);
    }
  });

  it("rejects invalid careers URLs and out-of-range hiring months", () => {
    const invalid = validateServerInput(companySchema, {
      name: "Test Corp",
      track: "pakistan_mto",
      country: "Pakistan",
      hiringMonths: [13],
      careersPageUrl: "javascript:alert(1)",
    });
    expect(invalid.ok).toBe(false);
  });
});

describe("Documents Module", () => {
  it("accepts allowed PDF, PNG, JPG, and DOCX uploads within 10 MB", () => {
    const pdf = validateUploadFile({
      name: "Ahsan Resume 2026.pdf",
      type: "application/pdf",
      size: 512_000,
    });
    expect(pdf.ok).toBe(true);
    if (pdf.ok) {
      expect(pdf.sanitizedName).toBe("Ahsan_Resume_2026.pdf");
    }

    const docx = validateUploadFile({
      name: "Transcript.docx",
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size: 1_024_000,
    });
    expect(docx.ok).toBe(true);
  });

  it("rejects oversized, empty, and disallowed upload files", () => {
    expect(
      validateUploadFile({
        name: "huge.pdf",
        type: "application/pdf",
        size: 11 * 1024 * 1024,
      }).ok
    ).toBe(false);

    expect(
      validateUploadFile({
        name: "empty.pdf",
        type: "application/pdf",
        size: 0,
      }).ok
    ).toBe(false);

    expect(
      validateUploadFile({
        name: "payload.html",
        type: "text/html",
        size: 1024,
      }).ok
    ).toBe(false);

    expect(
      validateUploadFile({
        name: "installer.exe",
        type: "application/octet-stream",
        size: 2048,
      }).ok
    ).toBe(false);
  });

  it("validates document metadata and rejects non-http external links", () => {
    const valid = validateServerInput(documentMetadataSchema, {
      title: "BS CS Transcript",
      docType: "transcript",
      fileName: "transcript.pdf",
      mimeType: "application/pdf",
      sizeBytes: 250000,
      externalUrl: "https://drive.google.com/file/d/example",
      versionLabel: "Sem 4",
    });
    expect(valid.ok).toBe(true);

    const invalid = validateServerInput(documentMetadataSchema, {
      title: "Bad Link",
      docType: "other",
      fileName: "link.txt",
      externalUrl: "ftp://example.com/file.pdf",
    });
    expect(invalid.ok).toBe(false);
  });
});

describe("International Module", () => {
  it("validates all 5 target countries (UAE, Qatar, Saudi Arabia, Turkey, China)", () => {
    expect(INTERNATIONAL_COUNTRIES).toEqual(["UAE", "Qatar", "Saudi Arabia", "Turkey", "China"]);

    for (const plan of INITIAL_INTERNATIONAL_SEED) {
      const outcome = validateServerInput(internationalCountrySchema, {
        country: plan.country,
        visaNotes: plan.visa_notes,
        languageToLearn: plan.language_to_learn,
        relevantCertifications: plan.relevant_certifications,
        checklist: plan.checklist,
        notes: plan.notes,
      });
      expect(outcome.ok).toBe(true);
    }
  });
});

describe("Migration 00000000000003 RLS & Storage Security", () => {
  it("enforces RLS on international_readiness and per-user policies on pathtracker-documents", () => {
    const sql = readFileSync(
      join(
        process.cwd(),
        "supabase/migrations/00000000000003_companies_documents_international.sql"
      ),
      "utf8"
    );

    expect(sql).toContain("ALTER TABLE public.international_readiness ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("ALTER TABLE public.international_readiness FORCE ROW LEVEL SECURITY");
    expect(sql).toContain("pathtracker-documents");
    expect(sql).toContain("storage.objects");
    expect(sql).toContain("auth.uid()::text");
  });
});
