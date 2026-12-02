import type { ReferenceRecord } from "./reference";

export type CatalogFilters = {
  query: string;
  tissue: string;
  minTpm: number;
  minTau: number;
  sort: string;
  excludeCultured: boolean;
};
export function filterCatalog(
  records: ReferenceRecord[],
  filters: CatalogFilters,
) {
  const terms = filters.query
    .trim()
    .toUpperCase()
    .split(/[\s,;]+/)
    .filter(Boolean);
  return records
    .filter((record) => {
      if (terms.length && !terms.some((term) => record.gene.includes(term)))
        return false;
      const values = filters.excludeCultured ? record.normal : record.all;
      const value = filters.tissue
        ? (record.tissues.find((item) => item.tissue === filters.tissue)?.tpm ??
          null)
        : values.max;
      return (
        value !== null &&
        value >= filters.minTpm &&
        (filters.minTau === 0 ||
          (values.tau !== null && values.tau >= filters.minTau))
      );
    })
    .sort((a, b) => {
      const statsA = filters.excludeCultured ? a.normal : a.all;
      const statsB = filters.excludeCultured ? b.normal : b.all;
      const metricA = filters.sort === "tau" ? statsA.tau : statsA.max;
      const metricB = filters.sort === "tau" ? statsB.tau : statsB.max;
      return filters.sort === "gene"
        ? a.gene.localeCompare(b.gene)
        : (metricB ?? -1) - (metricA ?? -1) || a.gene.localeCompare(b.gene);
    });
}
export function readBoundedNumber(
  value: string | null,
  fallback: number,
  min: number,
  max: number,
) {
  if (value === null || value.trim() === "") return fallback;
  const number = Number(value);
  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}
