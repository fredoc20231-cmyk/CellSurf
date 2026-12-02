import type { ReferenceRecord } from "./reference";

export type CategoryCoverage = {
  category: string;
  observed: number;
  slots: number;
};

/** Counts only available bundled records, not missing lookup placeholders. */
export function getPlatformMetrics(records: readonly ReferenceRecord[]) {
  const available = records.filter(
    (record) => record.status === "bundled_reference",
  );
  const categories = new Map<string, CategoryCoverage>();
  let observedValueCount = 0;
  let valueSlotCount = 0;
  for (const record of available) {
    for (const value of record.tissues) {
      const category = categories.get(value.tissue) ?? {
        category: value.tissue,
        observed: 0,
        slots: 0,
      };
      category.slots += 1;
      valueSlotCount += 1;
      // A measured zero is an observation. Missingness must not become zero.
      if (value.tpm !== null && Number.isFinite(value.tpm)) {
        category.observed += 1;
        observedValueCount += 1;
      }
      categories.set(value.tissue, category);
    }
  }
  return {
    geneCount: new Set(available.map((record) => record.gene)).size,
    categoryCount: categories.size,
    observedValueCount,
    valueSlotCount,
    missingValueCount: valueSlotCount - observedValueCount,
    categoryCoverage: Array.from(categories.values()).sort((a, b) =>
      a.category.localeCompare(b.category),
    ),
  };
}

/** Global search sends symbols to the existing URL-restorable catalog search. */
export function catalogSearchPath(query: string) {
  const trimmed = query.trim().slice(0, 100);
  return `/database${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ""}`;
}
