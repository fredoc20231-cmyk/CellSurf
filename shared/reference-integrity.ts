export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export interface ReferenceSnapshot {
  source: string;
  tissues: string[];
  genes: Record<string, Record<string, number | null>>;
  // Original upstream metadata is retained, not substituted with computed tau.
  tau?: Record<string, number | null>;
  [key: string]: JsonValue;
}

export interface ReferenceCoverage {
  geneCount: number;
  categoryCount: number;
  culturedCategoryCount: number;
  observedValueCount: number;
  missingValueCount: number;
}

// Resource bounds are implementation limits, not claims about GTEx completeness.
export const REFERENCE_SNAPSHOT_LIMITS = Object.freeze({
  maxGenes: 100_000,
  maxCategories: 256,
  maxMeasurements: 2_000_000,
  maxSourceLength: 4_096,
  maxGeneLength: 64,
  maxCategoryLength: 128,
});
export const CANONICAL_JSON_LIMITS = Object.freeze({
  maxDepth: 64,
  maxNodes: 2_100_000,
  maxStringLength: 1_000_000,
  maxOutputLength: 64_000_000,
});

function fail(detail: string): never {
  throw new Error(`Invalid reference snapshot: ${detail}`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * Canonical JSON for this application's fingerprints: recursively sort object
 * keys by JavaScript's lexicographic (UTF-16) order, retaining array order and
 * JSON.stringify's primitive encoding. This is not a raw-file-byte checksum.
 * Only plain JSON data is accepted; no toJSON hooks or getters are invoked.
 * Shared non-cyclic objects are valid, but cycles, sparse arrays, extra array
 * properties, symbols, accessors and hidden object properties are rejected.
 */
export function canonicalJson(value: unknown): string {
  const ancestors = new WeakSet<object>();
  const parts: string[] = [];
  let nodes = 0;
  let outputLength = 0;
  function append(part: string) {
    outputLength += part.length;
    if (outputLength > CANONICAL_JSON_LIMITS.maxOutputLength) {
      throw new Error("Canonical JSON output exceeds size limit");
    }
    parts.push(part);
  }
  function encodeString(text: string) {
    if (text.length > CANONICAL_JSON_LIMITS.maxStringLength) {
      throw new Error("Canonical JSON string exceeds size limit");
    }
    return JSON.stringify(text);
  }
  function visit(current: unknown, depth: number): void {
    if (++nodes > CANONICAL_JSON_LIMITS.maxNodes) {
      throw new Error("Canonical JSON exceeds node limit");
    }
    if (depth > CANONICAL_JSON_LIMITS.maxDepth) {
      throw new Error("Canonical JSON exceeds depth limit");
    }
    if (current === null) {
      append("null");
      return;
    }
    if (typeof current === "string") {
      append(encodeString(current));
      return;
    }
    if (typeof current === "boolean") {
      append(current ? "true" : "false");
      return;
    }
    if (typeof current === "number") {
      if (!Number.isFinite(current)) {
        throw new Error("Canonical JSON rejects nonfinite numbers");
      }
      append(JSON.stringify(current));
      return;
    }
    if (typeof current !== "object") {
      throw new Error("Canonical JSON rejects non-JSON values");
    }
    const array = Array.isArray(current);
    if (!array && !isPlainObject(current)) {
      throw new Error("Canonical JSON requires plain objects or arrays");
    }
    if (ancestors.has(current)) {
      throw new Error("Canonical JSON rejects cyclic data");
    }
    ancestors.add(current);
    const keys = Reflect.ownKeys(current);
    if (keys.some((key) => typeof key !== "string")) {
      throw new Error("Canonical JSON rejects symbol properties");
    }
    if (array) {
      if (current.length > CANONICAL_JSON_LIMITS.maxNodes) {
        throw new Error("Canonical JSON array exceeds size limit");
      }
      if (keys.length !== current.length + 1) {
        throw new Error(
          "Canonical JSON rejects sparse arrays or extra properties",
        );
      }
      append("[");
      for (let i = 0; i < current.length; i++) {
        const descriptor = Object.getOwnPropertyDescriptor(current, String(i));
        if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
          throw new Error("Canonical JSON requires dense data-only arrays");
        }
        if (i) append(",");
        visit(descriptor.value, depth + 1);
      }
      append("]");
    } else {
      if (keys.length > CANONICAL_JSON_LIMITS.maxNodes) {
        throw new Error("Canonical JSON object exceeds size limit");
      }
      append("{");
      (keys as string[]).sort().forEach((key, index) => {
        const descriptor = Object.getOwnPropertyDescriptor(current, key)!;
        if (!descriptor.enumerable || !("value" in descriptor)) {
          throw new Error(
            "Canonical JSON requires enumerable data-only properties",
          );
        }
        if (index) append(",");
        append(encodeString(key));
        append(":");
        visit(descriptor.value, depth + 1);
      });
      append("}");
    }
    ancestors.delete(current);
  }
  visit(value, 0);
  return parts.join("");
}

/**
 * Fail closed before any profile is generated. Returns the original object,
 * without stripping metadata, reordering categories, coercing values or filling
 * missing observations. An omitted measurement or explicit null is missing;
 * zero is observed. Nonempty rows can still contain only explicit missing data.
 */
export function validateReferenceSnapshot(value: unknown): {
  snapshot: ReferenceSnapshot;
  coverage: ReferenceCoverage;
} {
  if (!isPlainObject(value)) fail("expected a plain snapshot object");
  // Validate all metadata too, including cycles and data JSON would omit/coerce.
  canonicalJson(value);
  const { source, tissues, genes } = value;
  if (
    typeof source !== "string" ||
    !source.trim() ||
    source.length > REFERENCE_SNAPSHOT_LIMITS.maxSourceLength
  ) {
    fail("source must be a nonempty bounded declaration");
  }
  if (
    !Array.isArray(tissues) ||
    tissues.length === 0 ||
    tissues.length > REFERENCE_SNAPSHOT_LIMITS.maxCategories
  ) {
    fail("tissues must be a nonempty bounded category array");
  }
  const categories = new Set<string>();
  const categoryIdentifiers = new Set<string>();
  for (const category of tissues) {
    if (
      typeof category !== "string" ||
      !/^[A-Za-z0-9_.-]+$/.test(category) ||
      category.length > REFERENCE_SNAPSHOT_LIMITS.maxCategoryLength
    ) {
      fail("category identifiers must be nonempty bounded identifiers");
    }
    const identifier = category.toUpperCase();
    if (categoryIdentifiers.has(identifier))
      fail("duplicate category identifier");
    categoryIdentifiers.add(identifier);
    categories.add(category);
  }
  if (!isPlainObject(genes)) fail("genes must be a plain object");
  const geneKeys = Object.keys(genes);
  if (
    geneKeys.length === 0 ||
    geneKeys.length > REFERENCE_SNAPSHOT_LIMITS.maxGenes
  ) {
    fail("genes must be a nonempty bounded collection");
  }
  const expectedValues = geneKeys.length * tissues.length;
  if (expectedValues > REFERENCE_SNAPSHOT_LIMITS.maxMeasurements) {
    fail("gene-category matrix exceeds size limit");
  }
  const identifiers = new Set<string>();
  // Detect aliases that would collide with the API's trim/uppercase lookup.
  for (const gene of geneKeys) {
    const identifier = gene.trim().toUpperCase();
    if (identifiers.has(identifier)) fail("duplicate gene identifier");
    identifiers.add(identifier);
  }
  let observedValueCount = 0;
  for (const gene of geneKeys) {
    if (
      !/^[A-Z0-9_.-]+$/.test(gene) ||
      gene.length > REFERENCE_SNAPSHOT_LIMITS.maxGeneLength
    ) {
      fail("gene identifiers must use the API's canonical uppercase format");
    }
    const row = genes[gene];
    if (!isPlainObject(row) || Object.keys(row).length === 0) {
      fail(`gene ${gene} must have a nonempty measurement object`);
    }
    for (const [category, tpm] of Object.entries(row)) {
      if (!categories.has(category))
        fail(`unexpected category key in gene ${gene}`);
      if (tpm === null) continue;
      if (typeof tpm !== "number" || !Number.isFinite(tpm) || tpm < 0) {
        fail(
          `TPM for ${gene}/${category} must be finite and nonnegative or null`,
        );
      }
      observedValueCount++;
    }
  }
  // If present, upstream tau is validated as metadata but never recomputed here.
  if (Object.prototype.hasOwnProperty.call(value, "tau")) {
    if (!isPlainObject(value.tau) || Object.keys(value.tau).length === 0) {
      fail("tau metadata must be a nonempty plain object when present");
    }
    for (const [gene, tau] of Object.entries(value.tau)) {
      if (!Object.prototype.hasOwnProperty.call(genes, gene)) {
        fail("unexpected gene identifier in tau metadata");
      }
      if (
        tau !== null &&
        (typeof tau !== "number" || !Number.isFinite(tau) || tau < 0 || tau > 1)
      ) {
        fail("tau metadata must be finite and between zero and one or null");
      }
    }
  }
  return {
    snapshot: value as ReferenceSnapshot,
    coverage: {
      geneCount: geneKeys.length,
      categoryCount: tissues.length,
      culturedCategoryCount: tissues.filter((category) =>
        category.startsWith("Cells_"),
      ).length,
      observedValueCount,
      missingValueCount: expectedValues - observedValueCount,
    },
  };
}
