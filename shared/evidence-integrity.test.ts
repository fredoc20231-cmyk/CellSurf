import { afterEach, describe, expect, it, vi } from "vitest";

const snapshotPath = "../client/data/gtex-v8-curated.json";
afterEach(() => {
  vi.doUnmock(snapshotPath);
  vi.resetModules();
});

describe("evidence initialization integrity", () => {
  it.each([
    {
      source: "invalid synthetic fixture",
      tissues: ["Liver"],
      genes: { TEST: { Liver: -1 } },
    },
    {
      source: "invalid synthetic fixture",
      tissues: ["Liver", "Liver"],
      genes: { TEST: { Liver: 1 } },
    },
    {
      source: "invalid synthetic fixture",
      tissues: ["Liver"],
      genes: { TEST: { Other: 1 } },
    },
    { source: "invalid synthetic fixture", tissues: ["Liver"], genes: {} },
  ])(
    "refuses module initialization before any profile can be generated for invalid bundle %#",
    async (snapshot) => {
      vi.resetModules();
      vi.doMock(snapshotPath, () => ({ default: snapshot }));
      await expect(import("./evidence")).rejects.toThrow(
        /Invalid reference snapshot/,
      );
    },
  );

  it("preserves every profile/array field, declared source, category order and missing values", async () => {
    const snapshot = {
      source: "Original synthetic fixture declaration",
      tissues: ["Lung", "Cells_Cultured_fibroblasts", "Liver"],
      genes: {
        TEST: { Lung: null, Cells_Cultured_fibroblasts: 2 },
        ZERO: { Lung: 0 },
      },
      tau: { TEST: 0.8, ZERO: null },
    };
    vi.resetModules();
    vi.doMock(snapshotPath, () => ({ default: snapshot }));
    const { profile, evidenceCatalog } = await import("./evidence");
    const result = profile(" test ");
    expect(Object.keys(result)).toEqual([
      "gene",
      "status",
      "source",
      "units",
      "tissues",
      "all",
      "normal",
      "maximumCategory",
      "limitations",
    ]);
    expect(result).toEqual({
      gene: "TEST",
      status: "bundled_reference",
      source: snapshot.source,
      units: "median TPM",
      tissues: [
        { tissue: "Lung", tpm: null },
        { tissue: "Cells_Cultured_fibroblasts", tpm: 2 },
        { tissue: "Liver", tpm: null },
      ],
      all: { n: 1, max: 2, tau: null },
      normal: { n: 0, max: null, tau: null },
      maximumCategory: "Cells_Cultured_fibroblasts",
      limitations:
        "Bulk normal RNA only; bundled snapshot not independently authenticated against upstream. Not surface protein, tumor expression, toxicity or clinical guidance.",
    });
    expect(evidenceCatalog()).toEqual([profile("TEST"), profile("ZERO")]);
    expect(profile("ZERO").all).toEqual({ n: 1, max: 0, tau: null });
    expect(
      profile("UNKNOWN").tissues.every((tissue) => tissue.tpm === null),
    ).toBe(true);
    expect(snapshot.tau.TEST).toBe(0.8);
  });
});

describe("missing measurement own-property integrity", () => {
  it("does not read inherited object properties as RNA observations", async () => {
    vi.resetModules();
    vi.doMock(snapshotPath, () => ({
      default: {
        source: "Synthetic prototype-category fixture",
        tissues: ["Liver", "constructor", "toString", "__proto__"],
        genes: { TEST: { Liver: 0 } },
      },
    }));
    const { profile } = await import("./evidence");
    expect(profile("TEST").tissues).toEqual([
      { tissue: "Liver", tpm: 0 },
      { tissue: "constructor", tpm: null },
      { tissue: "toString", tpm: null },
      { tissue: "__proto__", tpm: null },
    ]);
    expect(profile("TEST").all).toEqual({ n: 1, max: 0, tau: null });
  });
});
