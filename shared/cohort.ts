export type Sample = {
  patient: string;
  group: "tumor" | "normal";
  gene: string;
  tpm: number;
};
export type Cohort = {
  study: string;
  release: string;
  processing: string;
  rows: Sample[];
};

const owns = (value: object, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

export function parseCohort(input: unknown): Cohort {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Expected cohort object");
  const x = input as Cohort;
  for (const key of ["study", "release", "processing"] as const) {
    const value = x[key];
    if (
      !owns(x, key) ||
      typeof value !== "string" ||
      !value.trim() ||
      value.length > 500
    ) {
      throw Error("Study, release and processing are required");
    }
  }
  if (
    !owns(x, "rows") ||
    !Array.isArray(x.rows) ||
    !x.rows.length ||
    x.rows.length > 50000
  ) {
    throw Error("Provide 1–50000 rows");
  }
  const seen = new Set<string>(),
    groups = new Map<string, string>();
  for (const row of x.rows) {
    if (
      !row ||
      typeof row !== "object" ||
      Array.isArray(row) ||
      !["patient", "gene", "group", "tpm"].every((key) => owns(row, key)) ||
      typeof row.patient !== "string" ||
      !row.patient.trim() ||
      row.patient !== row.patient.trim() ||
      row.patient.length > 100 ||
      typeof row.gene !== "string" ||
      !/^[A-Z0-9][A-Z0-9.-]{0,39}$/.test(row.gene) ||
      (row.group !== "tumor" && row.group !== "normal") ||
      typeof row.tpm !== "number" ||
      !Number.isFinite(row.tpm) ||
      row.tpm < 0 ||
      row.tpm > 1e6
    ) {
      throw Error(
        "Invalid row; use canonical uppercase gene, unpadded patient ID, group and finite nonnegative TPM <= 1000000",
      );
    }
    // Tuple encoding avoids collisions even for punctuation or prototype-like IDs.
    const key = JSON.stringify([row.patient, row.gene]);
    if (seen.has(key))
      throw Error("Duplicate patient-gene row; aggregate replicates first");
    seen.add(key);
    if (groups.has(row.patient) && groups.get(row.patient) !== row.group) {
      throw Error(
        "Paired or mixed groups are not supported by this unpaired design",
      );
    }
    groups.set(row.patient, row.group);
  }
  return x;
}

export function quantile(a: number[], q: number): number | null {
  if (!Number.isFinite(q) || q < 0 || q > 1)
    throw Error("Quantile probability must be finite and in [0, 1]");
  if (!Array.isArray(a))
    throw Error("Quantile requires an array of finite numbers");
  // Iteration, unlike Array.every, also rejects holes rather than excluding them silently.
  for (const value of a) {
    if (!Number.isFinite(value))
      throw Error("Quantile requires finite numeric measurements");
  }
  if (!a.length) return null;
  const s = [...a].sort((a, b) => a - b),
    i = (s.length - 1) * q,
    l = Math.floor(i);
  const low = s[l],
    high = s[Math.ceil(i)],
    weight = i - l;
  if (weight === 0) return low;
  // Subtracting opposite-sign extreme finite values can overflow.
  return low < 0 && high > 0
    ? low * (1 - weight) + high * weight
    : low + (high - low) * weight;
}

export function wilson(k: number, n: number) {
  if (
    !Number.isSafeInteger(k) ||
    !Number.isSafeInteger(n) ||
    n < 0 ||
    k < 0 ||
    k > n
  ) {
    throw Error(
      "Wilson interval requires safe integer counts with 0 <= successes <= patients",
    );
  }
  if (n === 0) return null;
  const z = 1.959963984540054,
    p = k / n,
    z2OverN = (z * z) / n,
    d = 1 + z2OverN;
  const m = (p + z2OverN / 2) / d;
  const h = (z * Math.sqrt((p * (1 - p) + z2OverN / 4) / n)) / d;
  return [k === 0 ? 0 : Math.max(0, m - h), k === n ? 1 : Math.min(1, m + h)];
}

// Algebraically log2((tumor + pseudocount) / (normal + pseudocount)).
// log1p preserves small contrasts; log differences avoid extreme ratio overflow/underflow.
function descriptiveContrast(
  tumor: number,
  normal: number,
  pseudocount: number,
): number {
  const relativeDifference = (tumor - normal) / (normal + pseudocount);
  if (
    Number.isFinite(relativeDifference) &&
    Math.abs(relativeDifference) <= 0.5
  ) {
    return Math.log1p(relativeDifference) / Math.LN2;
  }
  return Math.log2(tumor + pseudocount) - Math.log2(normal + pseudocount);
}

export function analyzeCohort(
  input: unknown,
  threshold: number,
  pseudocount = 1,
) {
  const x = parseCohort(input);
  if (
    !Number.isFinite(threshold) ||
    threshold <= 0 ||
    !Number.isFinite(pseudocount) ||
    pseudocount <= 0
  ) {
    throw Error("Positive finite threshold and pseudocount required");
  }
  const genes = new Map<string, { tumor: number[]; normal: number[] }>();
  for (const row of x.rows) {
    if (!genes.has(row.gene)) genes.set(row.gene, { tumor: [], normal: [] });
    genes.get(row.gene)![row.group].push(row.tpm);
  }
  const results = Array.from(genes, ([gene, g]) => {
    const t = quantile(g.tumor, 0.5),
      n = quantile(g.normal, 0.95);
    const k = g.tumor.filter((v) => v >= threshold).length;
    return {
      gene,
      tumorN: g.tumor.length,
      normalN: g.normal.length,
      tumorMedian: t,
      normalQ95: n,
      prevalence: g.tumor.length ? k / g.tumor.length : null,
      prevalenceCI: wilson(k, g.tumor.length),
      contrast:
        t !== null && n !== null
          ? descriptiveContrast(t, n, pseudocount)
          : null,
    };
  }).sort((a, b) => a.gene.localeCompare(b.gene));
  return {
    study: x.study,
    release: x.release,
    processing: x.processing,
    threshold,
    pseudocount,
    results,
    limitations:
      "User-supplied data, provenance and patient independence not independently verified. Descriptive contrast only, not differential expression or toxicity; TPM must be comparably processed. Missing observations excluded; prevalence denominator is observed patients per gene. Wilson intervals assume independent patients; paired or mixed groups are rejected.",
  };
}
