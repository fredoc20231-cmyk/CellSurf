import { describe, expect, it } from "vitest";
import { evidenceCatalog, profile } from "../../shared/evidence";
import type { ReferenceRecord } from "./reference";
import { catalogSearchPath, getPlatformMetrics } from "./platformMetrics";

const fixture = (
  gene: string,
  tissues: ReferenceRecord["tissues"],
): ReferenceRecord => ({
  ...profile(gene),
  status: "bundled_reference",
  units: "median TPM",
  tissues,
});

describe("loaded catalog metrics", () => {
  it("derives all coverage from the real bundled records", () => {
    const records = evidenceCatalog() as ReferenceRecord[];
    const result = getPlatformMetrics(records);
    const values = records.flatMap((record) => record.tissues);
    expect(result.geneCount).toBe(records.length);
    expect(result.categoryCount).toBe(
      new Set(values.map((value) => value.tissue)).size,
    );
    expect(result.valueSlotCount).toBe(values.length);
    expect(result.observedValueCount).toBe(
      values.filter((value) => value.tpm !== null).length,
    );
    expect(result.missingValueCount).toBe(
      values.filter((value) => value.tpm === null).length,
    );
    expect(
      result.categoryCoverage.reduce(
        (sum, category) => sum + category.observed,
        0,
      ),
    ).toBe(result.observedValueCount);
    expect(
      result.categoryCoverage.reduce(
        (sum, category) => sum + category.slots,
        0,
      ),
    ).toBe(result.valueSlotCount);
  });

  it("counts measured zeros but keeps null/nonfinite values missing", () => {
    const result = getPlatformMetrics([
      fixture("FOLR1", [
        { tissue: "Zeta", tpm: 0 },
        { tissue: "Alpha", tpm: null },
      ]),
      fixture("EPCAM", [
        { tissue: "Zeta", tpm: 2 },
        { tissue: "Alpha", tpm: NaN },
      ]),
    ]);
    expect(result).toMatchObject({
      geneCount: 2,
      categoryCount: 2,
      observedValueCount: 2,
      valueSlotCount: 4,
      missingValueCount: 2,
      categoryCoverage: [
        { category: "Alpha", observed: 0, slots: 2 },
        { category: "Zeta", observed: 2, slots: 2 },
      ],
    });
  });

  it("excludes missing lookup placeholders from available bundled scope", () => {
    const result = getPlatformMetrics([
      fixture("FOLR1", [{ tissue: "Kidney", tpm: 0 }]),
      profile("UNKNOWN") as ReferenceRecord,
    ]);
    expect(result).toMatchObject({
      geneCount: 1,
      categoryCount: 1,
      observedValueCount: 1,
      valueSlotCount: 1,
    });
    expect(getPlatformMetrics([])).toMatchObject({
      geneCount: 0,
      categoryCount: 0,
      observedValueCount: 0,
      valueSlotCount: 0,
    });
  });
});

describe("catalog search navigation", () => {
  it("uses the working catalog URL and preserves encoded OR queries", () => {
    expect(catalogSearchPath("  FOLR1, EPCAM  ")).toBe(
      "/database?q=FOLR1%2C%20EPCAM",
    );
    expect(catalogSearchPath("A&B")).toBe("/database?q=A%26B");
    expect(catalogSearchPath("  ")).toBe("/database");
    expect(
      new URLSearchParams(catalogSearchPath("A".repeat(101)).split("?")[1]).get(
        "q",
      ),
    ).toHaveLength(100);
  });
});
