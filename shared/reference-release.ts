import { z } from "zod";
import { REFERENCE_SNAPSHOT_LIMITS } from "./reference-integrity";

const limits = REFERENCE_SNAPSHOT_LIMITS;
const count = z.number().int().nonnegative();
const text = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((value) => value.trim().length > 0, "Text must not be blank");
const messages = z.array(text(4_096)).min(1).max(64);

/** Client-safe public release contract; hashing is exclusively server-side. */
export const referenceReleaseSchema = z
  .object({
    schemaVersion: z.literal(1),
    releaseId: text(128),
    source: z
      .object({
        declaredName: text(limits.maxSourceLength),
        upstreamVersion: z.literal("GTEx v8"),
        upstreamAuthenticated: z.literal(false),
        retrievalDate: z.null(),
        licenseStatus: z.literal("unverified"),
      })
      .strict(),
    integrity: z
      .object({
        algorithm: z.literal("SHA-256"),
        scope: z.literal("canonical-bundled-snapshot"),
        digest: z.string().regex(/^[a-f0-9]{64}$/),
        status: z.literal("passed"),
      })
      .strict(),
    coverage: z
      .object({
        geneCount: count.min(1).max(limits.maxGenes),
        categoryCount: count.min(1).max(limits.maxCategories),
        culturedCategoryCount: count.max(limits.maxCategories),
        observedValueCount: count.max(limits.maxMeasurements),
        missingValueCount: count.max(limits.maxMeasurements),
      })
      .strict(),
    evidence: z
      .object({
        rna: z.literal("bundled_reference"),
        surfaceLocalization: z.literal("not_measured"),
        extracellularAccessibility: z.literal("not_measured"),
        antibodyValidation: z.literal("not_measured"),
        clinicalSuitability: z.literal("not_established"),
      })
      .strict(),
    checks: z
      .array(
        z
          .object({
            id: text(64),
            label: text(256),
            status: z.enum(["passed", "warning"]),
            detail: text(4_096),
          })
          .strict(),
      )
      .min(1)
      .max(64),
    scientificRelease: z
      .object({
        ready: z.literal(false),
        blockers: messages,
      })
      .strict(),
    limitations: messages,
  })
  .strict()
  .superRefine((release, context) => {
    if (
      release.releaseId !==
      `cellsurf-gtex-v8-sha256-${release.integrity.digest}`
    ) {
      context.addIssue({
        code: "custom",
        path: ["releaseId"],
        message: "Release identity must match the canonical snapshot digest",
      });
    }
    const coverage = release.coverage;
    if (coverage.culturedCategoryCount > coverage.categoryCount) {
      context.addIssue({
        code: "custom",
        path: ["coverage", "culturedCategoryCount"],
        message: "Cultured category count cannot exceed declared categories",
      });
    }
    const expected = coverage.geneCount * coverage.categoryCount;
    if (expected > limits.maxMeasurements) {
      context.addIssue({
        code: "custom",
        path: ["coverage"],
        message: "Gene-category matrix exceeds the snapshot size limit",
      });
    }
    if (coverage.observedValueCount + coverage.missingValueCount !== expected) {
      context.addIssue({
        code: "custom",
        path: ["coverage"],
        message:
          "Observed and missing values must total the declared gene-category matrix",
      });
    }
    const identifiers = new Set<string>();
    release.checks.forEach((check, index) => {
      if (identifiers.has(check.id)) {
        context.addIssue({
          code: "custom",
          path: ["checks", index, "id"],
          message: "Check IDs must be unique",
        });
      }
      identifiers.add(check.id);
    });
  });

export type ReferenceRelease = z.infer<typeof referenceReleaseSchema>;
