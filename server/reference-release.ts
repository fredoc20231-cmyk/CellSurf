import { createHash } from "node:crypto";
import bundledSnapshot from "../client/data/gtex-v8-curated.json";
import {
  canonicalJson,
  validateReferenceSnapshot,
} from "../shared/reference-integrity";
import {
  referenceReleaseSchema,
  type ReferenceRelease,
} from "../shared/reference-release";

/** Validate and fingerprint parsed bundled content, never a filesystem path. */
export function createReferenceRelease(value: unknown): ReferenceRelease {
  const { snapshot, coverage } = validateReferenceSnapshot(value);
  // Includes the actual source declaration, category array order, gene matrix,
  // upstream tau and any other original JSON metadata, not generated profiles.
  const digest = createHash("sha256")
    .update(canonicalJson(snapshot), "utf8")
    .digest("hex");
  return referenceReleaseSchema.parse({
    schemaVersion: 1,
    releaseId: `cellsurf-gtex-v8-sha256-${digest}`,
    source: {
      declaredName: snapshot.source,
      upstreamVersion: "GTEx v8",
      upstreamAuthenticated: false,
      retrievalDate: null,
      licenseStatus: "unverified",
    },
    integrity: {
      algorithm: "SHA-256",
      scope: "canonical-bundled-snapshot",
      digest,
      status: "passed",
    },
    coverage,
    evidence: {
      rna: "bundled_reference",
      surfaceLocalization: "not_measured",
      extracellularAccessibility: "not_measured",
      antibodyValidation: "not_measured",
      clinicalSuitability: "not_established",
    },
    checks: [
      {
        id: "structural-integrity",
        label: "Bundled snapshot structural integrity",
        status: "passed",
        detail:
          "Nonempty bounded source, categories, gene collection and measurement objects; unique category and canonical gene identifiers; no unexpected measurement categories. Original JSON metadata is retained.",
      },
      {
        id: "numeric-integrity",
        label: "Bundled numeric integrity",
        status: "passed",
        detail:
          "Observed TPM values are finite and nonnegative. Omitted or null measurements remain missing, not zero. Upstream tau metadata, when present, is checked for finite values in [0, 1] but is not substituted for computed profile summaries.",
      },
      {
        id: "measurement-coverage",
        label: "Bundled measurement coverage",
        status: coverage.missingValueCount ? "warning" : "passed",
        detail: `${coverage.observedValueCount} observed and ${coverage.missingValueCount} missing gene-category measurements across ${coverage.geneCount} genes and ${coverage.categoryCount} declared categories, including ${coverage.culturedCategoryCount} Cells_ cultured categories. These counts describe only the bundle, not GTEx or surfaceome completeness.`,
      },
      {
        id: "content-fingerprint",
        label: "Canonical bundled-content fingerprint",
        status: "passed",
        detail:
          "SHA-256 was computed over UTF-8 canonical JSON of the complete original parsed snapshot, with sorted object keys and preserved array order. This content identifier is not a raw-file-byte hash, an upstream checksum comparison, or source authentication.",
      },
      {
        id: "upstream-authentication",
        label: "Upstream source authentication",
        status: "warning",
        detail:
          "The snapshot declares GTEx v8 but has not been independently authenticated against pinned upstream files or responses. Passing structural checks and computing a checksum do not authenticate that declaration.",
      },
      {
        id: "retrieval-provenance",
        label: "Retrieval provenance",
        status: "warning",
        detail:
          "An authenticated retrieval date and pinned original response provenance are not available; retrievalDate remains null. No date is inferred from the build, filesystem or current request.",
      },
      {
        id: "license-provenance",
        label: "License verification",
        status: "warning",
        detail:
          "The bundled data's applicable license and permission provenance have not been verified. No license status is inferred from the declared source or a checksum.",
      },
      {
        id: "evidence-boundaries",
        label: "Surface and clinical evidence availability",
        status: "warning",
        detail:
          "Bulk RNA measurements do not measure surface localization, extracellular accessibility or antibody validation, and do not establish clinical suitability.",
      },
    ],
    scientificRelease: {
      ready: false,
      blockers: [
        "Independently authenticate the bundled snapshot against pinned upstream GTEx v8 data and identifiers.",
        "Establish authenticated retrieval provenance, including a retrieval date and original response or source-file records.",
        "Verify the applicable bundled-data license and permission provenance.",
        "Integrate independently verified surface localization, extracellular accessibility and antibody evidence before making surface-marker validation claims.",
        "Establish independent disease-context and clinical benchmarks before any clinical suitability claim.",
      ],
    },
    limitations: [
      "This small bundled GTEx v8 reference contains bulk median RNA TPM, not a complete GTEx catalog or a validated surface-protein atlas.",
      "The declared upstream source and version are not independently authenticated; structural integrity and a content fingerprint cannot establish authenticity.",
      "The digest covers the complete canonical parsed snapshot, including original metadata and ordered categories, not raw JSON bytes, generated profiles or external upstream data.",
      "Missing observations remain missing; observed zero TPM is distinct from absent or null measurements.",
      "Cells_ categories are cultured-cell references and are not normal tissue specimens; profile normal summaries exclude them.",
      "Surface localization, extracellular accessibility and antibody validation are not measured; tumor expression, toxicity, therapeutic efficacy and clinical suitability are not established.",
      "Retrieval provenance and applicable license verification remain unresolved; this manifest is not a scientific-release certification.",
    ],
  });
}

// Module initialization fails closed if the bundled snapshot cannot be validated.
export const referenceRelease: ReferenceRelease =
  createReferenceRelease(bundledSnapshot);
