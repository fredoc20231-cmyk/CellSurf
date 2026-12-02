import { analyzeCohort, parseCohort, wilson } from "./cohort";

export function prioritize(
  input: unknown,
  threshold: number,
  minPatients = 20,
) {
  if (!Number.isSafeInteger(minPatients) || minPatients < 2) {
    throw Error("Minimum patients must be a safe integer >= 2");
  }
  const analysis = analyzeCohort(input, threshold);
  const eligible = analysis.results.filter(
    (x) =>
      x.tumorN >= minPatients &&
      x.normalN >= minPatients &&
      x.prevalenceCI !== null &&
      x.normalQ95 !== null &&
      x.contrast !== null,
  );
  const eligibleSet = new Set(eligible);
  const dominates = (
    a: (typeof eligible)[number],
    b: (typeof eligible)[number],
  ) => {
    const x = [a.prevalenceCI![0], -a.normalQ95!, a.contrast!];
    const y = [b.prevalenceCI![0], -b.normalQ95!, b.contrast!];
    return x.every((v, i) => v >= y[i]) && x.some((v, i) => v > y[i]);
  };
  return {
    study: analysis.study,
    release: analysis.release,
    processing: analysis.processing,
    threshold,
    minPatients,
    results: analysis.results.map((x) => ({
      ...x,
      status: !eligibleSet.has(x)
        ? "insufficient"
        : eligible.some((a) => dominates(a, x))
          ? "dominated"
          : "pareto",
    })),
    limitations:
      "Exploratory RNA-only Pareto front: maximize lower Wilson prevalence bound and log2 contrast, minimize normal Q95. Objectives are correlated; not a validated therapeutic rank. Minimum sample count is an exploratory filter, not a power calculation. Patient independence and comparable processing are user-supplied assumptions, not independently verified.",
  };
}

export function comparePair(
  input: unknown,
  geneA: string,
  geneB: string,
  thresholdA: number,
  thresholdB: number,
) {
  const canonicalGene = (gene: string) =>
    typeof gene === "string" && /^[A-Z0-9][A-Z0-9.-]{0,39}$/.test(gene);
  if (
    geneA === geneB ||
    !canonicalGene(geneA) ||
    !canonicalGene(geneB) ||
    !Number.isFinite(thresholdA) ||
    thresholdA <= 0 ||
    !Number.isFinite(thresholdB) ||
    thresholdB <= 0
  ) {
    throw Error(
      "Two distinct canonical uppercase genes and positive finite thresholds required",
    );
  }
  const data = parseCohort(input);
  const group = (kind: "tumor" | "normal") => {
    const rows = new Map<string, Map<string, number>>();
    for (const r of data.rows) {
      if (r.group !== kind) continue;
      // Include every observed patient: absence of both markers is also incomplete.
      if (!rows.has(r.patient)) rows.set(r.patient, new Map());
      if (r.gene === geneA || r.gene === geneB)
        rows.get(r.patient)!.set(r.gene, r.tpm);
    }
    const complete = [...rows.values()].filter(
      (r) => r.has(geneA) && r.has(geneB),
    );
    const n = complete.length;
    const a = complete.filter((r) => r.get(geneA)! >= thresholdA).length;
    const b = complete.filter((r) => r.get(geneB)! >= thresholdB).length;
    const and = complete.filter(
      (r) => r.get(geneA)! >= thresholdA && r.get(geneB)! >= thresholdB,
    ).length;
    const or = a + b - and;
    const stat = (k: number) => ({
      count: k,
      fraction: n ? k / n : null,
      ci: wilson(k, n),
    });
    return {
      n,
      incomplete: rows.size - n,
      a: stat(a),
      b: stat(b),
      and: stat(and),
      or: stat(or),
    };
  };
  return {
    study: data.study,
    release: data.release,
    geneA,
    geneB,
    thresholdA,
    thresholdB,
    tumor: group("tumor"),
    normal: group("normal"),
    limitations:
      "Patient-level bulk RNA joint detection, not single-cell co-expression, protein co-localization, therapeutic logic-gate performance or safety. Complete pairs only; missing observations are not negative. Incomplete counts include all observed patients missing either or both requested genes. Wilson intervals assume independent patients, which user-supplied identifiers cannot establish.",
  };
}
