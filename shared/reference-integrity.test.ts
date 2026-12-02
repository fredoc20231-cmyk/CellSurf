import { describe, expect, it, vi } from "vitest";
import bundledSnapshot from "../client/data/gtex-v8-curated.json";
import {
  canonicalJson,
  CANONICAL_JSON_LIMITS,
  REFERENCE_SNAPSHOT_LIMITS,
  validateReferenceSnapshot,
} from "./reference-integrity";

function fixture() {
  return {
    source: "Declared synthetic test fixture, not biological data",
    tissues: ["Liver", "Cells_Cultured_fibroblasts", "Lung"],
    genes: {
      TEST1: { Liver: 0, Cells_Cultured_fibroblasts: 2, Lung: null },
      TEST2: { Liver: 3 },
    },
    tau: { TEST1: 1, TEST2: null },
    metadata: { original: ["keep", "order"], sourceVersion: "fixture" },
  };
}

describe("canonical JSON", () => {
  it("sorts all object keys lexicographically, including numeric-looking keys, but preserves array order", () => {
    const a = {
      z: [{ b: 2, a: 1 }, null, false],
      "2": "two",
      "10": "ten",
      a: 'quoted"\n雪',
    };
    const b = {
      a: 'quoted"\n雪',
      "10": "ten",
      "2": "two",
      z: [{ a: 1, b: 2 }, null, false],
    };
    expect(canonicalJson(a)).toBe(canonicalJson(b));
    expect(canonicalJson(a)).toBe(
      '{"10":"ten","2":"two","a":"quoted\\\"\\n雪","z":[{"a":1,"b":2},null,false]}',
    );
    expect(canonicalJson([1, 2])).not.toBe(canonicalJson([2, 1]));
    expect(JSON.parse(canonicalJson(a))).toEqual(a);
  });

  it("does not mutate input and accepts null-prototype objects and repeated non-cyclic references", () => {
    const shared = { b: 2, a: 1 };
    const input = Object.freeze({ z: shared, a: shared });
    expect(canonicalJson(input)).toBe('{"a":{"a":1,"b":2},"z":{"a":1,"b":2}}');
    expect(Object.keys(input)).toEqual(["z", "a"]);
    expect(
      canonicalJson(Object.assign(Object.create(null), { b: 2, a: 1 })),
    ).toBe('{"a":1,"b":2}');
    expect(canonicalJson(JSON.parse('{"__proto__":{"x":1}}'))).toBe(
      '{"__proto__":{"x":1}}',
    );
  });

  it.each([
    undefined,
    () => 1,
    Symbol("fixture"),
    1n,
    NaN,
    Infinity,
    -Infinity,
    new Date(0),
    new Map(),
    new Set(),
    new Number(1),
    /fixture/,
  ])(
    "rejects non-JSON or nonfinite value %# rather than normalizing it",
    (value) => {
      expect(() => canonicalJson(value)).toThrow();
      expect(() => canonicalJson({ nested: value })).toThrow();
      expect(() => canonicalJson([value])).toThrow();
    },
  );

  it("rejects custom instances, toJSON hooks, accessors, symbols and hidden properties without invoking them", () => {
    const hook = vi.fn(() => "normalized");
    expect(() => canonicalJson({ toJSON: hook })).toThrow();
    const getter = vi.fn(() => 1);
    const accessor = Object.defineProperty({}, "value", {
      get: getter,
      enumerable: true,
    });
    expect(() => canonicalJson(accessor)).toThrow();
    expect(() =>
      canonicalJson(Object.defineProperty({}, "hidden", { value: 1 })),
    ).toThrow();
    expect(() => canonicalJson({ [Symbol("hidden")]: 1 })).toThrow();
    class Fixture {
      value = 1;
    }
    expect(() => canonicalJson(new Fixture())).toThrow();
    expect(hook).not.toHaveBeenCalled();
    expect(getter).not.toHaveBeenCalled();
  });

  it("rejects sparse arrays, extra array properties and array accessors", () => {
    expect(() => canonicalJson(new Array(2))).toThrow();
    expect(() => canonicalJson(Object.assign([1], { extra: 2 }))).toThrow();
    const accessor = [1];
    Object.defineProperty(accessor, "0", { get: () => 1, enumerable: true });
    expect(() => canonicalJson(accessor)).toThrow();
  });

  it("rejects cycles in objects and arrays", () => {
    const object: Record<string, unknown> = {};
    object.self = object;
    const array: unknown[] = [];
    array.push(array);
    expect(() => canonicalJson(object)).toThrow(/cyclic/);
    expect(() => canonicalJson(array)).toThrow(/cyclic/);
  });

  it("bounds recursion, strings and containers", () => {
    let nested: unknown = null;
    for (let i = 0; i <= CANONICAL_JSON_LIMITS.maxDepth; i++)
      nested = { nested };
    expect(() => canonicalJson(nested)).toThrow(/depth limit/);
    expect(() =>
      canonicalJson("a".repeat(CANONICAL_JSON_LIMITS.maxStringLength + 1)),
    ).toThrow(/string exceeds/);
    expect(() =>
      canonicalJson(new Array(CANONICAL_JSON_LIMITS.maxNodes + 1)),
    ).toThrow(/array exceeds/);
  });
});

describe("reference snapshot integrity", () => {
  it("validates the actual unchanged bundle and preserves every upstream field", () => {
    const before = canonicalJson(bundledSnapshot);
    const result = validateReferenceSnapshot(bundledSnapshot);
    expect(result.snapshot).toBe(bundledSnapshot);
    expect(canonicalJson(result.snapshot)).toBe(before);
    expect(result.snapshot.tau).toEqual(bundledSnapshot.tau);
    expect(result.coverage).toEqual({
      geneCount: 41,
      categoryCount: 54,
      culturedCategoryCount: 2,
      observedValueCount: 2214,
      missingValueCount: 0,
    });
  });

  it("counts omitted/null measurements as missing while retaining observed zeros and metadata", () => {
    const input = fixture();
    const before = canonicalJson(input);
    const { snapshot, coverage } = validateReferenceSnapshot(input);
    expect(snapshot).toBe(input);
    expect(coverage).toEqual({
      geneCount: 2,
      categoryCount: 3,
      culturedCategoryCount: 1,
      observedValueCount: 3,
      missingValueCount: 3,
    });
    expect(snapshot.genes.TEST1.Liver).toBe(0);
    expect(snapshot.genes.TEST1.Lung).toBeNull();
    expect(
      Object.prototype.hasOwnProperty.call(snapshot.genes.TEST2, "Lung"),
    ).toBe(false);
    expect(canonicalJson(input)).toBe(before);
  });

  it("allows a nonempty row of explicit missing values without inventing observations", () => {
    const input = fixture();
    input.genes.TEST1 = {
      Liver: null,
      Cells_Cultured_fibroblasts: null,
      Lung: null,
    };
    expect(validateReferenceSnapshot(input).coverage).toMatchObject({
      observedValueCount: 1,
      missingValueCount: 5,
    });
  });

  it.each([
    null,
    [],
    {},
    { source: "", tissues: ["Liver"], genes: { TEST: { Liver: 1 } } },
    { source: " ", tissues: ["Liver"], genes: { TEST: { Liver: 1 } } },
    { source: "fixture", tissues: [], genes: { TEST: { Liver: 1 } } },
    { source: "fixture", tissues: ["Liver"], genes: {} },
    { source: "fixture", tissues: ["Liver"], genes: [] },
    { source: "fixture", tissues: ["Liver"], genes: { TEST: {} } },
    { source: "fixture", tissues: ["Liver"], genes: { TEST: null } },
    { source: "fixture", tissues: ["Liver"], genes: { TEST: [] } },
  ])("fails closed on missing or empty expected structure %#", (input) => {
    expect(() => validateReferenceSnapshot(input)).toThrow();
  });

  it.each(["", " Liver", "Liver ", "bad/category", 12, null])(
    "rejects invalid category identifier %#",
    (category) => {
      expect(() =>
        validateReferenceSnapshot({ ...fixture(), tissues: [category] }),
      ).toThrow();
    },
  );

  it("rejects duplicate category identifiers and gene lookup aliases", () => {
    expect(() =>
      validateReferenceSnapshot({ ...fixture(), tissues: ["Liver", "Liver"] }),
    ).toThrow(/duplicate category/);
    expect(() =>
      validateReferenceSnapshot({ ...fixture(), tissues: ["Liver", "liver"] }),
    ).toThrow(/duplicate category/);
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        genes: { TEST1: { Liver: 1 }, test1: { Liver: 2 } },
      }),
    ).toThrow(/duplicate gene/);
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        genes: { TEST1: { Liver: 1 }, " TEST1 ": { Liver: 2 } },
      }),
    ).toThrow(/duplicate gene/);
  });

  it.each(["", "test", " TEST ", "TEST/bad", "a".repeat(65)])(
    "rejects noncanonical or oversized gene identifier %#",
    (gene) => {
      expect(() =>
        validateReferenceSnapshot({
          source: "fixture",
          tissues: ["Liver"],
          genes: { [gene]: { Liver: 1 } },
        }),
      ).toThrow();
    },
  );

  it("rejects unexpected category keys, even if their value is null", () => {
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        genes: { TEST: { Liver: 1, Unexpected: null } },
      }),
    ).toThrow(/unexpected category/);
  });

  it.each([-1, NaN, Infinity, -Infinity, "1", false, undefined, {}, []])(
    "rejects invalid TPM %# without coercion",
    (tpm) => {
      expect(() =>
        validateReferenceSnapshot({
          source: "fixture",
          tissues: ["Liver"],
          genes: { TEST: { Liver: tpm } },
        }),
      ).toThrow();
    },
  );

  it("rejects invalid upstream tau and non-JSON metadata while accepting additional original JSON metadata", () => {
    for (const tau of [-0.1, 1.1, "0.9", Infinity]) {
      expect(() =>
        validateReferenceSnapshot({ ...fixture(), tau: { TEST1: tau } }),
      ).toThrow();
    }
    expect(() =>
      validateReferenceSnapshot({ ...fixture(), tau: {} }),
    ).toThrow();
    expect(() =>
      validateReferenceSnapshot({ ...fixture(), tau: { UNKNOWN: 0.9 } }),
    ).toThrow(/unexpected gene/);
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        metadata: { omitted: undefined },
      }),
    ).toThrow();
    expect(validateReferenceSnapshot(fixture()).snapshot.metadata).toEqual(
      fixture().metadata,
    );
  });

  it("bounds source, category and gene lengths, collection sizes and matrix dimensions", () => {
    const limits = REFERENCE_SNAPSHOT_LIMITS;
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        source: "s".repeat(limits.maxSourceLength + 1),
      }),
    ).toThrow(/source/);
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        tissues: ["C".repeat(limits.maxCategoryLength + 1)],
      }),
    ).toThrow(/category identifiers/);
    expect(() =>
      validateReferenceSnapshot({
        ...fixture(),
        tissues: Array.from(
          { length: limits.maxCategories + 1 },
          (_, i) => `C${i}`,
        ),
      }),
    ).toThrow(/category array/);
    const tooManyGenes = Object.fromEntries(
      Array.from({ length: limits.maxGenes + 1 }, (_, i) => [
        `G${i}`,
        { Liver: 1 },
      ]),
    );
    expect(() =>
      validateReferenceSnapshot({
        source: "fixture",
        tissues: ["Liver"],
        genes: tooManyGenes,
      }),
    ).toThrow(/bounded collection/);
    const tissues = Array.from(
      { length: limits.maxCategories },
      (_, i) => `C${i}`,
    );
    const geneCount = Math.floor(limits.maxMeasurements / tissues.length) + 1;
    const genes = Object.fromEntries(
      Array.from({ length: geneCount }, (_, i) => [`G${i}`, { C0: 1 }]),
    );
    expect(() =>
      validateReferenceSnapshot({ source: "fixture", tissues, genes }),
    ).toThrow(/matrix exceeds/);
  });
});
