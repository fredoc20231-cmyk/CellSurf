import type { ReferenceRecord } from "./reference";

export type VisualizationScale = "linear" | "log1p";
export type VisualizationView = "profile" | "heatmap";
export const MAX_VISUALIZATION_GENES = 6;
export const MISSING_COLOR = "#e2e8f0";

export type VisualizationControls = {
  genes: string[];
  excludeCultured: boolean;
  scale: VisualizationScale;
  view: VisualizationView;
};

/** Resolve only catalog-backed selections. Invalid requests never become partial plots. */
export function resolveVisualizationControls(
  params: URLSearchParams,
  catalog: ReferenceRecord[],
) {
  const available = catalog.filter(
    (record) => record.status === "bundled_reference",
  );
  const defaultGene =
    available.find((record) => record.gene === "FOLR1")?.gene ??
    available[0]?.gene;
  const rawGenes = params.get("genes");
  const genes =
    rawGenes === null
      ? defaultGene
        ? [defaultGene]
        : []
      : [
          ...new Set(
            rawGenes
              .toUpperCase()
              .split(",")
              .map((gene) => gene.trim())
              .filter(Boolean),
          ),
        ];
  const scale = params.get("scale") ?? "linear";
  const view = params.get("view") ?? "profile";
  const cultured = params.get("cultured") ?? "include";
  const errors: string[] = [];
  for (const key of ["genes", "cultured", "scale", "view"]) {
    if (params.getAll(key).length > 1)
      errors.push(`Use the ${key} URL parameter only once.`);
  }
  if (rawGenes !== null && rawGenes.length > 4096) {
    errors.push(
      "The requested gene list is too long. Use at most six gene symbols.",
    );
  }
  if (genes.some((gene) => !/^[A-Z0-9_.-]{1,64}$/.test(gene))) {
    errors.push(
      "Invalid gene identifier: use 1–64 letters, digits, dots, underscores or hyphens per symbol.",
    );
  }
  const unknown = genes.filter(
    (gene) => !available.some((record) => record.gene === gene),
  );
  if (unknown.length)
    errors.push(
      `Not in this bundled reference: ${unknown.join(", ")}. Remove unknown genes or choose an available record.`,
    );
  if (genes.length > MAX_VISUALIZATION_GENES)
    errors.push(
      "This URL requests more than six genes. Remove genes to continue; no selection has been silently truncated.",
    );
  else if (view === "profile" && genes.length > 1)
    errors.push(
      "A profile displays exactly one gene. Remove genes or switch to Heatmap comparison; no gene has been silently dropped.",
    );
  if (scale !== "linear" && scale !== "log1p")
    errors.push("Unsupported scale. Choose linear or log1p.");
  if (view !== "profile" && view !== "heatmap")
    errors.push("Unsupported view. Choose profile or heatmap.");
  if (cultured !== "include" && cultured !== "exclude")
    errors.push(
      "Unsupported cultured-category setting. Choose include or exclude.",
    );
  const controls: VisualizationControls = {
    genes,
    excludeCultured: cultured === "exclude",
    scale: scale === "log1p" ? "log1p" : "linear",
    view: view === "heatmap" ? "heatmap" : "profile",
  };
  const byGene = new Map(available.map((record) => [record.gene, record]));
  return {
    controls,
    errors,
    available,
    // Fail closed, including known records requested alongside an unknown record.
    records: errors.length ? [] : genes.map((gene) => byGene.get(gene)!),
  };
}

/** Every interaction writes an explicit, restorable view without dropping other URL context. */
export function visualizationSearchParams(
  current: URLSearchParams,
  controls: VisualizationControls,
): URLSearchParams {
  const next = new URLSearchParams(current);
  next.set("genes", controls.genes.join(","));
  next.set("cultured", controls.excludeCultured ? "exclude" : "include");
  next.set("scale", controls.scale);
  next.set("view", controls.view);
  return next;
}

export type VisualizationRow = { category: string; values: (number | null)[] };

/** Stable category union handles absent categories as missing; never imputes zero. */
export function visualizationRows(
  records: ReferenceRecord[],
  excludeCultured: boolean,
): VisualizationRow[] {
  const categories = [
    ...new Set(
      records.flatMap((record) => record.tissues.map((item) => item.tissue)),
    ),
  ];
  const lookups = records.map(
    (record) => new Map(record.tissues.map((item) => [item.tissue, item.tpm])),
  );
  return categories
    .filter((category) => !excludeCultured || !category.startsWith("Cells_"))
    .map((category) => ({
      category,
      values: lookups.map((lookup) => lookup.get(category) ?? null),
    }));
}

function isMeasured(value: number | null | undefined): value is number {
  if (value === null || value === undefined) return false;
  if (!Number.isFinite(value) || value < 0)
    throw new Error("Visualization TPM must be finite and nonnegative.");
  return true;
}

export function transformedTpm(
  value: number,
  scale: VisualizationScale,
): number {
  if (!isMeasured(value)) throw new Error("A measured TPM value is required.");
  return scale === "log1p" ? Math.log1p(value) : value;
}

export type VisualizationDomain = {
  scale: VisualizationScale;
  maxTpm: number | null;
  maxMapped: number;
  measured: number;
  missing: number;
  zeros: number;
};

/** Zero-based domain shared by ALL shown cells; iterative max avoids spread limits. */
export function visualizationDomain(
  values: Iterable<number | null | undefined>,
  scale: VisualizationScale,
): VisualizationDomain {
  let maxTpm: number | null = null;
  let measured = 0;
  let missing = 0;
  let zeros = 0;
  for (const value of values) {
    if (!isMeasured(value)) {
      missing += 1;
      continue;
    }
    measured += 1;
    if (value === 0) zeros += 1;
    maxTpm = maxTpm === null ? value : Math.max(maxTpm, value);
  }
  return {
    scale,
    maxTpm,
    maxMapped: maxTpm === null ? 0 : transformedTpm(maxTpm, scale),
    measured,
    missing,
    zeros,
  };
}

/** Finite [0,1] output even for all-zero domains; missing retains a null mapping. */
export function mappedFraction(
  value: number | null | undefined,
  domain: VisualizationDomain,
): number | null {
  if (!isMeasured(value)) return null;
  if (domain.maxMapped === 0) return 0;
  return Math.max(
    0,
    Math.min(1, transformedTpm(value, domain.scale) / domain.maxMapped),
  );
}

/** Sequential teal ramp with a fixed, monotonic interpolation, not a per-gene scale. */
export function heatmapColor(fraction: number | null): string {
  if (fraction === null) return MISSING_COLOR;
  if (!Number.isFinite(fraction))
    throw new Error("Heatmap intensity must be finite.");
  const bounded = Math.max(0, Math.min(1, fraction));
  const low = [240, 253, 250];
  const high = [0, 109, 119];
  return `rgb(${low.map((channel, index) => Math.round(channel + (high[index] - channel) * bounded)).join(", ")})`;
}

/** Black/white switch verified to retain at least 4.5:1 contrast across the ramp. */
export function heatmapTextColor(fraction: number | null): string {
  if (fraction !== null && !Number.isFinite(fraction))
    throw new Error("Heatmap intensity must be finite.");
  return fraction !== null && fraction >= 0.86 ? "#ffffff" : "#000000";
}

/** Round-trip numeric text, not a rounded estimate; raw TPM is unaffected by display scale. */
export function exactTpm(value: number | null | undefined): string {
  return isMeasured(value) ? String(value) : "Not measured";
}

export function domainTicks(domain: VisualizationDomain) {
  const fractions =
    domain.maxTpm === null ? [] : domain.maxMapped === 0 ? [0] : [0, 0.5, 1];
  return fractions.map((fraction) => ({
    fraction,
    mapped: fraction * domain.maxMapped,
    tpm:
      fraction === 1
        ? (domain.maxTpm ?? 0)
        : domain.scale === "log1p"
          ? Math.expm1(fraction * domain.maxMapped)
          : fraction * domain.maxMapped,
  }));
}
