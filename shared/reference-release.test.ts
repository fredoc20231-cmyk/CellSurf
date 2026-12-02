import { describe, expect, it } from "vitest";
import { referenceReleaseSchema } from "./reference-release";
import {
  createReferenceRelease,
  referenceRelease,
} from "../server/reference-release";
import { REFERENCE_SNAPSHOT_LIMITS } from "./reference-integrity";

describe("reference release semantic integrity", () => {
  it("requires the stable release identity to match its complete snapshot digest", () => {
    expect(referenceReleaseSchema.safeParse(referenceRelease).success).toBe(
      true,
    );
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        releaseId: "wrong-release",
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        integrity: { ...referenceRelease.integrity, digest: "0".repeat(64) },
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        releaseId: `cellsurf-gtex-v8-sha256-${"0".repeat(64)}`,
        integrity: { ...referenceRelease.integrity, digest: "0".repeat(64) },
      }).success,
    ).toBe(true);
  });

  it("rejects inconsistent observed/missing totals and dimensions", () => {
    const coverage = referenceRelease.coverage;
    for (const change of [
      { observedValueCount: coverage.observedValueCount - 1 },
      { missingValueCount: 1 },
      { geneCount: coverage.geneCount + 1 },
      { categoryCount: coverage.categoryCount + 1 },
      { culturedCategoryCount: coverage.categoryCount + 1 },
      { geneCount: 0 },
      { categoryCount: 0 },
      { geneCount: REFERENCE_SNAPSHOT_LIMITS.maxGenes + 1 },
      { categoryCount: REFERENCE_SNAPSHOT_LIMITS.maxCategories + 1 },
      { observedValueCount: REFERENCE_SNAPSHOT_LIMITS.maxMeasurements + 1 },
      { missingValueCount: REFERENCE_SNAPSHOT_LIMITS.maxMeasurements + 1 },
    ]) {
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          coverage: { ...coverage, ...change },
        }).success,
      ).toBe(false);
    }
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        coverage: {
          geneCount: 100_000,
          categoryCount: 256,
          culturedCategoryCount: 0,
          observedValueCount: 2_000_000,
          missingValueCount: 0,
        },
      }).success,
    ).toBe(false);
  });

  it("accepts zero observed values and zero cultured categories when counts consistently represent explicit missing data", () => {
    const allMissing = createReferenceRelease({
      source: "Synthetic missing-only fixture",
      tissues: ["Liver"],
      genes: { TEST: { Liver: null } },
    });
    expect(allMissing.coverage).toEqual({
      geneCount: 1,
      categoryCount: 1,
      culturedCategoryCount: 0,
      observedValueCount: 0,
      missingValueCount: 1,
    });
    expect(referenceReleaseSchema.safeParse(allMissing).success).toBe(true);
  });

  it("rejects empty or oversized check, blocker and limitation arrays and duplicate check IDs", () => {
    expect(
      referenceReleaseSchema.safeParse({ ...referenceRelease, checks: [] })
        .success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        checks: Array.from({ length: 65 }, (_, i) => ({
          ...referenceRelease.checks[0],
          id: `check-${i}`,
        })),
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        checks: [referenceRelease.checks[0], referenceRelease.checks[0]],
      }).success,
    ).toBe(false);
    for (const messages of [[], Array.from({ length: 65 }, () => "fixture")]) {
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          limitations: messages,
        }).success,
      ).toBe(false);
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          scientificRelease: {
            ...referenceRelease.scientificRelease,
            blockers: messages,
          },
        }).success,
      ).toBe(false);
    }
  });

  it("rejects blank and oversized free text without stripping content", () => {
    for (const value of ["", " ", "x".repeat(4_097)]) {
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          source: { ...referenceRelease.source, declaredName: value },
        }).success,
      ).toBe(false);
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          limitations: [value],
        }).success,
      ).toBe(false);
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          scientificRelease: {
            ...referenceRelease.scientificRelease,
            blockers: [value],
          },
        }).success,
      ).toBe(false);
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          checks: [{ ...referenceRelease.checks[0], detail: value }],
        }).success,
      ).toBe(false);
    }
    for (const [key, max] of [
      ["id", 64],
      ["label", 256],
    ] as const) {
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          checks: [
            { ...referenceRelease.checks[0], [key]: "x".repeat(max + 1) },
          ],
        }).success,
      ).toBe(false);
    }
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        releaseId: "x".repeat(129),
      }).success,
    ).toBe(false);
  });
});
