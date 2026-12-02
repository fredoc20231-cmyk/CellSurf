import { describe, it, expect } from "vitest";
import { prioritize, comparePair } from "./prioritization";
import { wilson, type Cohort, type Sample } from "./cohort";

const rows: Sample[] = [
  { patient: "T1", group: "tumor", gene: "A", tpm: 20 },
  { patient: "T2", group: "tumor", gene: "A", tpm: 20 },
  { patient: "T1", group: "tumor", gene: "B", tpm: 20 },
  { patient: "T2", group: "tumor", gene: "B", tpm: 0 },
  { patient: "N1", group: "normal", gene: "A", tpm: 0 },
  { patient: "N2", group: "normal", gene: "A", tpm: 0 },
  { patient: "N1", group: "normal", gene: "B", tpm: 10 },
  { patient: "N2", group: "normal", gene: "B", tpm: 10 },
  { patient: "T3", group: "tumor", gene: "A", tpm: 20 },
];
const fixture: Cohort = {
  study: "synthetic",
  release: "test",
  processing: "test",
  rows,
};

const objectiveRows = (
  gene: string,
  tumor: number[],
  normal: number[],
): Sample[] => [
  ...tumor.map((tpm, i) => ({
    patient: `T${i}`,
    group: "tumor" as const,
    gene,
    tpm,
  })),
  ...normal.map((tpm, i) => ({
    patient: `N${i}`,
    group: "normal" as const,
    gene,
    tpm,
  })),
];

describe("exploratory Pareto prioritization", () => {
  it("excludes insufficient data at the default minimum", () => {
    expect(
      prioritize(fixture, 10).results.every((x) => x.status === "insufficient"),
    ).toBe(true);
  });

  it("detects dominance", () => {
    expect(prioritize(fixture, 10, 2).results.map((x) => x.status)).toEqual([
      "pareto",
      "dominated",
    ]);
  });

  it.each([
    0,
    1,
    -1,
    2.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
    "2",
    null,
  ])("rejects invalid minimum patient count %s", (min) =>
    expect(() => prioritize(fixture, 10, min as number)).toThrow(),
  );

  it.each([0, -1, NaN, Infinity, "10", null])(
    "rejects invalid threshold %s",
    (threshold) => {
      expect(() => prioritize(fixture, threshold as number, 2)).toThrow();
    },
  );

  it("requires both group counts per gene, not total cohort size", () => {
    const result = prioritize(
      {
        ...fixture,
        rows: [
          ...objectiveRows("A", [20, 20], [0, 0]),
          ...objectiveRows("B", [100, 100], [0]),
          ...objectiveRows("C", [], [0, 0]),
        ],
      },
      10,
      2,
    ).results;
    expect(result.map((x) => x.status)).toEqual([
      "pareto",
      "insufficient",
      "insufficient",
    ]);
  });

  it("does not let ineligible genes dominate eligible genes", () => {
    const result = prioritize(
      {
        ...fixture,
        rows: [
          ...objectiveRows("A", [10, 10], [5, 5]),
          ...objectiveRows("B", [100, 100], [0]),
        ],
      },
      10,
      2,
    ).results;
    expect(result.map((x) => x.status)).toEqual(["pareto", "insufficient"]);
  });

  it("retains ties on the front and requires a strict improvement for dominance", () => {
    const result = prioritize(
      {
        ...fixture,
        rows: [
          ...objectiveRows("A", [20, 20], [0, 0]),
          ...objectiveRows("B", [20, 20], [0, 0]),
          ...objectiveRows("C", [10, 10], [0, 0]),
        ],
      },
      10,
      2,
    ).results;
    expect(result.map((x) => x.status)).toEqual([
      "pareto",
      "pareto",
      "dominated",
    ]);
  });

  it("retains trade-offs instead of imposing an unvalidated scalar ranking", () => {
    const result = prioritize(
      {
        ...fixture,
        rows: [
          ...objectiveRows("A", [10, 10], [0, 0]),
          ...objectiveRows("B", [100, 100], [1, 1]),
        ],
      },
      10,
      2,
    ).results;
    expect(result.map((x) => x.status)).toEqual(["pareto", "pareto"]);
  });

  it("is invariant to row ordering", () => {
    expect(
      prioritize({ ...fixture, rows: [...rows].reverse() }, 10, 2),
    ).toEqual(prioritize(fixture, 10, 2));
  });
});

describe("complete-case patient pair detection", () => {
  it("uses complete cases with explicit missingness and inclusive thresholds", () => {
    const p = comparePair(fixture, "A", "B", 10, 10);
    expect(p.tumor).toMatchObject({
      n: 2,
      incomplete: 1,
      a: { count: 2 },
      b: { count: 1 },
      and: { count: 1, fraction: 0.5 },
      or: { count: 2, fraction: 1 },
    });
    expect(p.tumor.and.ci).toEqual(wilson(1, 2));
    expect(p.normal.b.fraction).toBe(1);
    expect(p.normal.and.fraction).toBe(0);
  });

  it("reports patients missing either or both markers without treating missing as zero", () => {
    const pair = comparePair(
      {
        ...fixture,
        rows: [
          ...rows,
          { patient: "T4", group: "tumor", gene: "C", tpm: 100 },
          { patient: "N3", group: "normal", gene: "C", tpm: 100 },
        ],
      },
      "A",
      "B",
      10,
      10,
    );
    expect(pair.tumor).toMatchObject({
      n: 2,
      incomplete: 2,
      and: { fraction: 0.5 },
      or: { fraction: 1 },
    });
    expect(pair.normal).toMatchObject({ n: 2, incomplete: 1 });
  });

  it("keeps all detection fractions and intervals null when no complete pairs exist", () => {
    const p = comparePair(fixture, "A", "C", 10, 10).tumor;
    expect(p).toMatchObject({ n: 0, incomplete: 3 });
    for (const stat of [p.a, p.b, p.and, p.or]) {
      expect(stat).toEqual({ count: 0, fraction: null, ci: null });
    }
  });

  it("reports all observed patients as incomplete if neither requested gene is measured", () => {
    const pair = comparePair(fixture, "C", "D", 10, 10);
    expect(pair.tumor).toMatchObject({ n: 0, incomplete: 3 });
    expect(pair.normal).toMatchObject({ n: 0, incomplete: 2 });
  });

  it("is symmetric when genes and their thresholds are swapped", () => {
    const forward = comparePair(fixture, "A", "B", 20, 10);
    const reverse = comparePair(fixture, "B", "A", 10, 20);
    for (const kind of ["tumor", "normal"] as const) {
      expect(forward[kind].a).toEqual(reverse[kind].b);
      expect(forward[kind].b).toEqual(reverse[kind].a);
      expect(forward[kind].and).toEqual(reverse[kind].and);
      expect(forward[kind].or).toEqual(reverse[kind].or);
      expect(forward[kind].n).toBe(reverse[kind].n);
      expect(forward[kind].incomplete).toBe(reverse[kind].incomplete);
    }
  });

  it("does not count explicit zero measurements as missing", () => {
    const pair = comparePair(
      {
        ...fixture,
        rows: [
          { patient: "__proto__", group: "tumor", gene: "A", tpm: 0 },
          { patient: "__proto__", group: "tumor", gene: "B", tpm: 0 },
          { patient: "constructor", group: "normal", gene: "A", tpm: 0 },
          { patient: "constructor", group: "normal", gene: "B", tpm: 0 },
        ],
      },
      "A",
      "B",
      10,
      10,
    );
    for (const kind of ["tumor", "normal"] as const) {
      expect(pair[kind]).toMatchObject({
        n: 1,
        incomplete: 0,
        and: { count: 0, fraction: 0 },
        or: { count: 0, fraction: 0 },
      });
    }
  });

  it.each(["", "a", " A", "A ", "__proto__", "A".repeat(41), 12, null, {}])(
    "rejects malformed pair gene %s",
    (gene) => {
      expect(() => comparePair(fixture, gene as string, "B", 10, 10)).toThrow();
      expect(() => comparePair(fixture, "A", gene as string, 10, 10)).toThrow();
    },
  );

  it("rejects identical genes", () => {
    expect(() => comparePair(fixture, "A", "A", 10, 10)).toThrow();
  });

  it.each([0, -1, NaN, Infinity, "10", null])(
    "rejects invalid pair threshold %s",
    (threshold) => {
      expect(() =>
        comparePair(fixture, "A", "B", threshold as number, 10),
      ).toThrow();
      expect(() =>
        comparePair(fixture, "A", "B", 10, threshold as number),
      ).toThrow();
    },
  );

  it("enforces duplicate and unpaired-group validation before counting", () => {
    expect(() =>
      comparePair({ ...fixture, rows: [...rows, rows[0]] }, "A", "B", 10, 10),
    ).toThrow(/Duplicate/);
    expect(() =>
      comparePair(
        {
          ...fixture,
          rows: [
            ...rows,
            {
              patient: "T1",
              group: "normal",
              gene: "C",
              tpm: 10,
            },
          ],
        },
        "A",
        "B",
        10,
        10,
      ),
    ).toThrow(/Paired or mixed/);
  });
});
