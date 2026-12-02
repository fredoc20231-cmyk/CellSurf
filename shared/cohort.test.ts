import { describe, it, expect } from "vitest";
import {
  analyzeCohort,
  parseCohort,
  quantile,
  wilson,
  type Cohort,
} from "./cohort";

const fixture: Cohort = {
  study: "synthetic unit test",
  release: "test",
  processing: "same synthetic TPM pipeline",
  rows: [
    { patient: "a", gene: "FOLR1", group: "tumor", tpm: 9 },
    { patient: "b", gene: "FOLR1", group: "tumor", tpm: 11 },
    { patient: "c", gene: "FOLR1", group: "normal", tpm: 1 },
  ],
};

const withRow = (patch: Record<string, unknown>) => ({
  ...fixture,
  rows: [{ ...fixture.rows[0], ...patch }],
});

describe("cohort validation", () => {
  it("accepts explicit zero measurements and the TPM upper bound", () => {
    expect(parseCohort(withRow({ tpm: 0 })).rows[0].tpm).toBe(0);
    expect(parseCohort(withRow({ tpm: 1e6 })).rows[0].tpm).toBe(1e6);
  });

  it.each([NaN, Infinity, -Infinity, -1, 1e6 + 1, null, undefined, "10"])(
    "rejects invalid TPM %s instead of inventing a measurement",
    (tpm) => expect(() => parseCohort(withRow({ tpm }))).toThrow(),
  );

  it.each(["study", "release", "processing"] as const)(
    "requires %s metadata",
    (field) => {
      for (const value of ["", "   ", null, "x".repeat(501)]) {
        expect(() => parseCohort({ ...fixture, [field]: value })).toThrow();
      }
    },
  );

  it("requires an object, own metadata and a nonempty bounded row array", () => {
    for (const input of [
      null,
      [],
      Object.create(fixture),
      Object.assign([], fixture),
    ]) {
      expect(() => parseCohort(input)).toThrow();
    }
    for (const rows of [
      null,
      [],
      new Array(1),
      Array(50001).fill(fixture.rows[0]),
    ]) {
      expect(() => parseCohort({ ...fixture, rows })).toThrow();
    }
  });

  it("rejects inherited row fields and array-shaped rows", () => {
    for (const row of [
      Object.create(fixture.rows[0]),
      Object.assign([], fixture.rows[0]),
    ]) {
      expect(() => parseCohort({ ...fixture, rows: [row] })).toThrow();
    }
    const { tpm, ...row } = fixture.rows[0];
    expect(() =>
      parseCohort({
        ...fixture,
        rows: [Object.assign(Object.create({ tpm }), row)],
      }),
    ).toThrow();
  });

  it.each(["", "   ", " a", "a ", "a".repeat(101), null, 12])(
    "rejects ambiguous or invalid patient identifier %s",
    (patient) => expect(() => parseCohort(withRow({ patient }))).toThrow(),
  );

  it.each([
    "",
    "folr1",
    " FOLR1",
    "FOLR1 ",
    "__proto__",
    "A".repeat(41),
    null,
    12,
  ])("requires canonical gene identifier %s", (gene) =>
    expect(() => parseCohort(withRow({ gene }))).toThrow(),
  );

  it("rejects duplicate observations rather than treating replicates as patients", () => {
    expect(() =>
      parseCohort({
        ...fixture,
        rows: [...fixture.rows, { ...fixture.rows[0] }],
      }),
    ).toThrow(/Duplicate/);
  });

  it("rejects group mixing even when a patient's genes do not overlap", () => {
    expect(() =>
      parseCohort({
        ...fixture,
        rows: [
          fixture.rows[0],
          { patient: "a", gene: "OTHER", group: "normal", tpm: 2 },
        ],
      }),
    ).toThrow(/Paired or mixed/);
    expect(() => parseCohort(withRow({ group: "paired" }))).toThrow();
  });

  it("handles prototype-like patient keys without conflating patients or groups", () => {
    const rows = ["__proto__", "constructor", "toString"].map((patient) => ({
      patient,
      gene: "CONSTRUCTOR",
      group: "tumor" as const,
      tpm: 10,
    }));
    const result = analyzeCohort({ ...fixture, rows }, 10).results[0];
    expect(result).toMatchObject({
      gene: "CONSTRUCTOR",
      tumorN: 3,
      normalN: 0,
      prevalence: 1,
    });
    expect(() =>
      parseCohort({
        ...fixture,
        rows: [rows[0], { ...rows[0], gene: "OTHER", group: "normal" }],
      }),
    ).toThrow(/Paired or mixed/);
  });
});

describe("cohort analysis", () => {
  it("computes observed prevalence, linearly interpolated Q95 and descriptive contrast", () => {
    const a = analyzeCohort(fixture, 10).results[0];
    expect(a).toMatchObject({
      tumorN: 2,
      normalN: 1,
      tumorMedian: 10,
      normalQ95: 1,
      prevalence: 0.5,
    });
    expect(a.contrast).toBeCloseTo(Math.log2(5.5));
  });

  it("uses an inclusive threshold and observed patients per gene", () => {
    const result = analyzeCohort(
      {
        ...fixture,
        rows: [
          ...fixture.rows,
          { patient: "d", gene: "OTHER", group: "tumor", tpm: 100 },
        ],
      },
      11,
    ).results.find((x) => x.gene === "FOLR1")!;
    expect(result).toMatchObject({ tumorN: 2, prevalence: 0.5 });
    expect(result.prevalenceCI).toEqual(wilson(1, 2));
  });

  it("keeps absent controls and absent tumors null", () => {
    expect(
      analyzeCohort({ ...fixture, rows: fixture.rows.slice(0, 2) }, 10)
        .results[0],
    ).toMatchObject({
      normalN: 0,
      normalQ95: null,
      contrast: null,
    });
    expect(
      analyzeCohort({ ...fixture, rows: fixture.rows.slice(2) }, 10).results[0],
    ).toMatchObject({
      tumorN: 0,
      tumorMedian: null,
      prevalence: null,
      prevalenceCI: null,
      contrast: null,
    });
  });

  it.each([0, -1, NaN, Infinity, -Infinity, "10", null])(
    "rejects threshold %s",
    (threshold) => {
      expect(() => analyzeCohort(fixture, threshold as number)).toThrow();
    },
  );

  it.each([0, -1, NaN, Infinity, -Infinity, "1", null])(
    "rejects pseudocount %s",
    (pseudocount) => {
      expect(() => analyzeCohort(fixture, 10, pseudocount as number)).toThrow();
    },
  );

  it.each([
    [1e6, 0],
    [0, 1e6],
  ])(
    "keeps extreme valid pseudocount contrasts finite (%s, %s)",
    (tumor, normal) => {
      const result = analyzeCohort(
        {
          ...fixture,
          rows: [
            { patient: "T", gene: "A", group: "tumor", tpm: tumor },
            { patient: "N", gene: "A", group: "normal", tpm: normal },
          ],
        },
        10,
        Number.MIN_VALUE,
      ).results[0];
      expect(Number.isFinite(result.contrast)).toBe(true);
      expect(result.contrast).toBeCloseTo(
        Math.log2(tumor + Number.MIN_VALUE) -
          Math.log2(normal + Number.MIN_VALUE),
      );
    },
  );

  it("preserves a small contrast under a large positive pseudocount", () => {
    const result = analyzeCohort(fixture, 10, Number.MAX_VALUE).results[0];
    expect(result.contrast).toBeGreaterThan(0);
    expect(Number.isFinite(result.contrast)).toBe(true);
  });

  it("avoids cancellation when the tumor/normal ratio is very small", () => {
    const tumor = 1e-10,
      normal = 1e6,
      pseudocount = 1e-20;
    const result = analyzeCohort(
      {
        ...fixture,
        rows: [
          { patient: "T", gene: "A", group: "tumor", tpm: tumor },
          { patient: "N", gene: "A", group: "normal", tpm: normal },
        ],
      },
      10,
      pseudocount,
    ).results[0];
    expect(result.contrast).toBeCloseTo(
      Math.log2(tumor + pseudocount) - Math.log2(normal + pseudocount),
      12,
    );
  });

  it("does not modify uploaded rows", () => {
    const before = JSON.stringify(fixture);
    analyzeCohort(fixture, 10);
    expect(JSON.stringify(fixture)).toBe(before);
  });
});

describe("descriptive statistical helpers", () => {
  it("interpolates quantiles without mutating the input", () => {
    const values = [10, 0];
    expect(quantile(values, 0.95)).toBeCloseTo(9.5);
    expect(quantile(values, 0)).toBe(0);
    expect(quantile(values, 1)).toBe(10);
    expect(quantile([2], 0.5)).toBe(2);
    expect(quantile([], 0.5)).toBeNull();
    expect(values).toEqual([10, 0]);
  });

  it.each([-1, 1.1, NaN, Infinity, -Infinity, "0.5", null])(
    "rejects invalid quantile probability %s",
    (q) => {
      expect(() => quantile([0, 10], q as number)).toThrow();
      expect(() => quantile([], q as number)).toThrow();
    },
  );

  it("rejects nonfinite, nonnumeric and sparse quantile values", () => {
    for (const values of [
      [NaN],
      [Infinity],
      [-Infinity],
      [null],
      ["1"],
      new Array(1),
    ]) {
      expect(() => quantile(values as number[], 0.5)).toThrow();
    }
  });

  it("interpolates extreme finite numbers without overflow", () => {
    expect(quantile([-Number.MAX_VALUE, Number.MAX_VALUE], 0.5)).toBe(0);
    expect(
      quantile([-Number.MAX_VALUE, Number.MAX_VALUE], 0.75)! / Number.MAX_VALUE,
    ).toBeCloseTo(0.5, 14);
    expect(quantile([Number.MAX_VALUE, Number.MAX_VALUE], 0.95)).toBe(
      Number.MAX_VALUE,
    );
  });

  it("computes independent-binomial Wilson intervals with exact boundary endpoints", () => {
    expect(wilson(0, 0)).toBeNull();
    expect(wilson(1, 2)![0]).toBeCloseTo(0.0945, 3);
    expect(wilson(0, 10)![0]).toBe(0);
    expect(wilson(10, 10)![1]).toBe(1);
    expect(wilson(0, 10)![1]).toBeCloseTo(1 - wilson(10, 10)![0]);
    const interval = wilson(1, Number.MAX_SAFE_INTEGER)!;
    expect(interval.every(Number.isFinite)).toBe(true);
    expect(interval[0]).toBeGreaterThanOrEqual(0);
    expect(interval[1]).toBeLessThanOrEqual(1);
  });

  it.each([
    [-1, 2],
    [3, 2],
    [0.5, 2],
    [1, 2.5],
    [0, -1],
    [1, 0],
    [NaN, 2],
    [1, NaN],
    [Infinity, 2],
    [0, Infinity],
    [0, Number.MAX_SAFE_INTEGER + 1],
    ["1", 2],
    [0, null],
  ])("rejects impossible or invalid binomial counts (%s, %s)", (k, n) => {
    expect(() => wilson(k as number, n as number)).toThrow();
  });
});
