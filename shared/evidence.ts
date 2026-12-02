import bundledSnapshot from "../client/data/gtex-v8-curated.json";
import { validateReferenceSnapshot } from "./reference-integrity";

// Fail closed at initialization, before profile/catalog generation. Preserve the
// original source declaration, metadata, category order and missing observations.
const { snapshot } = validateReferenceSnapshot(bundledSnapshot);
const matrix = snapshot.genes;
export function summarize(values: number[]) {
  if (values.some((v) => !Number.isFinite(v) || v < 0))
    throw new Error("Invalid TPM");
  const max = values.length ? Math.max(...values) : null;
  return {
    n: values.length,
    max,
    tau:
      max !== null && max > 0 && values.length > 1
        ? values.reduce((s, v) => s + 1 - v / max, 0) / (values.length - 1)
        : null,
  };
}
export function profile(gene: string) {
  const key = gene.trim().toUpperCase();
  const row = Object.prototype.hasOwnProperty.call(matrix, key)
    ? matrix[key]
    : undefined;
  const tissues = snapshot.tissues.map((tissue) => ({
    tissue,
    tpm:
      row && Object.prototype.hasOwnProperty.call(row, tissue)
        ? (row[tissue] ?? null)
        : null,
  }));
  const measured = tissues.filter(
    (t): t is { tissue: string; tpm: number } => t.tpm !== null,
  );
  const all = summarize(measured.map((t) => t.tpm));
  const normal = summarize(
    measured.filter((t) => !t.tissue.startsWith("Cells_")).map((t) => t.tpm),
  );
  return {
    gene: key,
    status: row ? "bundled_reference" : "missing",
    source: snapshot.source,
    units: "median TPM",
    tissues,
    all,
    normal,
    maximumCategory: measured.find((t) => t.tpm === all.max)?.tissue ?? null,
    limitations:
      "Bulk normal RNA only; bundled snapshot not independently authenticated against upstream. Not surface protein, tumor expression, toxicity or clinical guidance.",
  };
}
export function evidenceCatalog() {
  return Object.keys(matrix).sort().map(profile);
}
export function sensitivity(tauMin: number, tpmMin: number) {
  if (
    !Number.isFinite(tauMin) ||
    tauMin < 0 ||
    tauMin > 1 ||
    !Number.isFinite(tpmMin) ||
    tpmMin < 0
  )
    throw new Error("Invalid thresholds");
  const eligible = evidenceCatalog().filter(
    (p) => p.all.tau !== null && p.all.tau >= tauMin,
  );
  return {
    tauMin,
    tpmMin,
    eligible: eligible.length,
    aboveBoth: eligible.filter((p) => p.all.max !== null && p.all.max >= tpmMin)
      .length,
    total: Object.keys(matrix).length,
    interpretation: "Exploratory descriptive cutoffs, not clinical thresholds.",
  };
}
