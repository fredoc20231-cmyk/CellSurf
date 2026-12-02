import { analyzeCohort, parseCohort, type Cohort } from "@shared/cohort";
import { comparePair, prioritize } from "@shared/prioritization";

export const MAX_FILE_BYTES = 10_000_000;
export const PSEUDOCOUNT_TPM = 1;

export function positiveThreshold(value: string): number | null {
  if (!value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

export function minimumPatients(value: string): number | null {
  if (!value.trim()) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 2 ? number : null;
}

export type LocalCohort = {
  data: Cohort;
  filename: string;
  bytes: number;
};

type LocalFile = Pick<File, "name" | "size" | "text">;

/** Superseded reads (including errors) cannot replace the active file. */
export class LatestCohortReader {
  private revision = 0;

  get token() {
    return this.revision;
  }

  isCurrent(token: number) {
    return token === this.revision;
  }

  invalidate() {
    this.revision += 1;
  }

  async read(file: LocalFile): Promise<LocalCohort | null> {
    const revision = ++this.revision;
    try {
      if (file.size > MAX_FILE_BYTES) {
        throw new Error(
          "File exceeds 10 MB (10,000,000 bytes). Choose a smaller JSON file.",
        );
      }
      const text = await file.text();
      if (revision !== this.revision) return null;
      const parsed = parseCohort(JSON.parse(text) as unknown);
      // Keep only the supported schema in memory, not unrelated JSON fields.
      const data: Cohort = {
        study: parsed.study,
        release: parsed.release,
        processing: parsed.processing,
        rows: parsed.rows.map(({ patient, group, gene, tpm }) => ({
          patient,
          group,
          gene,
          tpm,
        })),
      };
      return { data, filename: file.name, bytes: file.size };
    } catch (error) {
      if (revision !== this.revision) return null;
      if (error instanceof SyntaxError) {
        throw new Error(
          "The file is not valid JSON. Check its syntax and try again.",
        );
      }
      throw error;
    }
  }
}

export function aggregateExport({
  cohort,
  frontier,
  pair,
  minN,
  sourceBytes,
}: {
  cohort: ReturnType<typeof analyzeCohort>;
  frontier: ReturnType<typeof prioritize>;
  pair: ReturnType<typeof comparePair> | null;
  minN: number;
  sourceBytes: number;
}) {
  // Whitelist source metadata and aggregate outputs. Never spread the local
  // input object or include rows, patient codes, or the local file name.
  return {
    schema: "cellsurf.aggregate-analysis.v1",
    exportedAt: new Date().toISOString(),
    source: {
      kind: "user-supplied local JSON",
      study: cohort.study,
      release: cohort.release,
      processing: cohort.processing,
      bytes: sourceBytes,
      independentlyVerified: false,
    },
    settings: {
      thresholdTPM: cohort.threshold,
      pseudocountTPM: cohort.pseudocount,
      minNPerGroup: minN,
      selectedPair: pair
        ? {
            geneA: pair.geneA,
            geneB: pair.geneB,
            thresholdATPM: pair.thresholdA,
            thresholdBTPM: pair.thresholdB,
          }
        : null,
      design: "unpaired independent patients",
      prevalenceDenominator: "observed tumor patients per gene",
      pairDenominator: "patients with both selected genes measured",
      incompletePairs:
        "all observed patients missing either or both selected genes",
      confidenceInterval: "95% Wilson",
      normalQ95: "linearly interpolated 95th percentile",
      missingMeasurements: "excluded, not zero or negative",
      units: {
        expression: "TPM",
        prevalence: "fraction (0–1)",
        contrast: "log2((tumor median + 1 TPM)/(normal Q95 + 1 TPM))",
      },
    },
    cohort,
    frontier,
    pair,
    privacy:
      "Aggregate results only; no patient rows or local file name included. Review user-supplied metadata before sharing.",
  };
}

/** Small schema fixture: deliberately synthetic and not a biological benchmark. */
export const SYNTHETIC_TEMPLATE: Cohort = {
  study: "SYNTHETIC EXAMPLE ONLY — not biological evidence",
  release: "synthetic-schema-v1",
  processing: "Invented TPM values for testing the JSON schema only",
  rows: [
    { patient: "SYN-T01", group: "tumor", gene: "FOLR1", tpm: 12 },
    { patient: "SYN-T01", group: "tumor", gene: "EPCAM", tpm: 8 },
    { patient: "SYN-T02", group: "tumor", gene: "FOLR1", tpm: 7 },
    { patient: "SYN-T02", group: "tumor", gene: "EPCAM", tpm: 14 },
    { patient: "SYN-N01", group: "normal", gene: "FOLR1", tpm: 2 },
    { patient: "SYN-N01", group: "normal", gene: "EPCAM", tpm: 3 },
    { patient: "SYN-N02", group: "normal", gene: "FOLR1", tpm: 1 },
    { patient: "SYN-N02", group: "normal", gene: "EPCAM", tpm: 4 },
  ],
};
