import { describe, expect, it } from "vitest";
import { evidenceCatalog, profile } from "../../shared/evidence";
import { referenceRelease } from "../../server/reference-release";
import { referenceSchema } from "./reference";
import {
  createResearchReport,
  researchReportContext,
  verifyResearchReport,
} from "./researchReport";
import { LatestResearchReportReader, MAX_REPORT_BYTES } from "./reportReader";

const date = "2026-12-02T03:00:00.000Z";
const record = () => referenceSchema.parse(profile("FOLR1"));
const report = () =>
  createResearchReport(
    [record()],
    referenceRelease,
    researchReportContext("single_record", "/targets/FOLR1"),
    date,
  );

describe("reproducible reference reports", () => {
  it("produces a deterministic report and verifies its canonical checksum", async () => {
    const first = await report();
    const second = await report();
    expect(first).toEqual(second);
    expect((await verifyResearchReport(first)).matches).toBe(true);
    expect(first.integrity.digest).toMatch(/^[a-f0-9]{64}$/);
    expect(first.payload.release.integrity.digest).toBe(
      referenceRelease.integrity.digest,
    );
    expect(first.payload.records[0].tissues).toHaveLength(
      referenceRelease.coverage.categoryCount,
    );
  });
  it("detects a validly shaped payload change", async () => {
    const value = await report();
    value.payload.createdAt = "2026-12-03T03:00:00.000Z";
    expect((await verifyResearchReport(value)).matches).toBe(false);
  });
  it("verifies a reordered JSON object without changing the canonical digest", async () => {
    const value = await report();
    const reversed = Object.fromEntries(
      Object.entries(value.payload).reverse(),
    );
    expect(
      (await verifyResearchReport({ ...value, payload: reversed })).matches,
    ).toBe(true);
  });
  it("rejects unsupported payload fields instead of silently discarding them", async () => {
    const value = await report();
    const withUnknown = structuredClone(value) as unknown as {
      payload: { release: { source: Record<string, unknown> } };
    };
    withUnknown.payload.release.source.patientRows = [
      { patient: "PRIVATE-PATIENT", tpm: 12 },
    ];
    await expect(verifyResearchReport(withUnknown)).rejects.toThrow(
      /unsupported|unrecognized/i,
    );
  });
  it("rejects invalid numeric values and inconsistent scientific summaries", async () => {
    const value = await report();
    value.payload.records[0].all.max =
      (value.payload.records[0].all.max ?? 0) + 1;
    await expect(verifyResearchReport(value)).rejects.toThrow(/summary/);
    const bad = record();
    bad.tissues[0].tpm = -1;
    await expect(
      createResearchReport(
        [bad],
        referenceRelease,
        researchReportContext("selected", "/database"),
        date,
      ),
    ).rejects.toThrow();
  });
  it("rejects duplicates, unknown sources, and incomplete release exports", async () => {
    await expect(
      createResearchReport(
        [record(), record()],
        referenceRelease,
        researchReportContext("selected", "/database"),
        date,
      ),
    ).rejects.toThrow(/unique/);
    const bad = record();
    bad.source = "Unverified alternative dataset";
    await expect(
      createResearchReport(
        [bad],
        referenceRelease,
        researchReportContext("selected", "/database"),
        date,
      ),
    ).rejects.toThrow(/source/);
    await expect(
      createResearchReport(
        [record()],
        referenceRelease,
        researchReportContext("complete_release", "/release"),
        date,
      ),
    ).rejects.toThrow(/every declared gene/);
  });
  it("exports all reference records and all measured categories", async () => {
    const records = evidenceCatalog().map((item) =>
      referenceSchema.parse(item),
    );
    const value = await createResearchReport(
      records,
      referenceRelease,
      researchReportContext("complete_release", "/release"),
      date,
    );
    expect(value.payload.records).toHaveLength(
      referenceRelease.coverage.geneCount,
    );
    expect(
      value.payload.records.every(
        (item) =>
          item.tissues.length === referenceRelease.coverage.categoryCount,
      ),
    ).toBe(true);
    expect((await verifyResearchReport(value)).matches).toBe(true);
  });
  it("captures only allowlisted view context, not URL tokens, pages, hashes or unrelated fields", async () => {
    const context = researchReportContext(
      "all_filtered",
      "/database",
      "?q=FOLR1&tpm=1&cultured=exclude&page=2&access_token=SECRET&patient=PRIVATE",
    );
    expect(context.parameters).toEqual({
      q: "FOLR1",
      tpm: "1",
      cultured: "exclude",
    });
    const value = await createResearchReport(
      [record()],
      referenceRelease,
      context,
      date,
    );
    const text = JSON.stringify(value);
    expect(text).not.toContain("SECRET");
    expect(text).not.toContain("PRIVATE");
    expect(value.payload.privacy.containsPatientData).toBe(false);
    expect(value.payload.limitations.join(" ")).toContain("not authorship");
  });
  it("rejects external routes and oversized context values", () => {
    expect(() =>
      researchReportContext("selected", "https://example.org"),
    ).toThrow();
    expect(() =>
      researchReportContext("selected", "/database", `q=${"x".repeat(4097)}`),
    ).toThrow();
  });
});

describe("local research-report verification", () => {
  it("returns only a result summary, not report rows or a filename", async () => {
    const text = JSON.stringify(await report());
    const reader = new LatestResearchReportReader();
    const result = await reader.read({
      size: text.length,
      text: async () => text,
    });
    expect(result?.matches).toBe(true);
    expect(result?.recordCount).toBe(1);
    expect(result).not.toHaveProperty("records");
    expect(result).not.toHaveProperty("filename");
  });
  it("rejects oversized and invalid JSON files", async () => {
    const reader = new LatestResearchReportReader();
    await expect(
      reader.read({ size: MAX_REPORT_BYTES + 1, text: async () => "{}" }),
    ).rejects.toThrow(/5 MB/);
    await expect(
      reader.read({ size: 1, text: async () => "{" }),
    ).rejects.toThrow(/not valid JSON/);
  });
  it("ignores a superseded slow read", async () => {
    let finish!: (text: string) => void;
    const text = JSON.stringify(await report());
    const reader = new LatestResearchReportReader();
    const old = reader.read({
      size: 1,
      text: () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    });
    const current = await reader.read({
      size: text.length,
      text: async () => text,
    });
    finish(text);
    expect(current?.matches).toBe(true);
    expect(await old).toBeNull();
  });
  it("ignores a superseded invalid file and an unmounted read", async () => {
    let finish!: (text: string) => void;
    const reader = new LatestResearchReportReader();
    const old = reader.read({
      size: 1,
      text: () =>
        new Promise<string>((resolve) => {
          finish = resolve;
        }),
    });
    reader.invalidate();
    finish("invalid");
    expect(await old).toBeNull();
  });
});
