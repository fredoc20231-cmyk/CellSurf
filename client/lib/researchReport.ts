import { z } from "zod";
import { canonicalJson } from "../../shared/reference-integrity";
import {
  referenceReleaseSchema,
  type ReferenceRelease,
} from "../../shared/reference-release";
import { referenceSchema, type ReferenceRecord } from "./reference";

const scopes = [
  "all_filtered",
  "selected",
  "single_record",
  "comparison",
  "complete_release",
] as const;
export type ResearchReportScope = (typeof scopes)[number];
const allowedParameters = [
  "q",
  "tissue",
  "tpm",
  "tau",
  "sort",
  "cultured",
  "selected",
  "genes",
  "scale",
  "view",
] as const;
const contextSchema = z.object({
  scope: z.enum(scopes),
  route: z
    .string()
    .max(160)
    .regex(
      /^\/(?:database|analysis|evidence|visualizations|surface-explorer|compare|release|targets\/[A-Z0-9_.-]{1,64})?$/,
    ),
  parameters: z.partialRecord(z.enum(allowedParameters), z.string().max(4096)),
});
const payloadSchema = z
  .object({
    schemaVersion: z.literal(1),
    kind: z.literal("cellsurf-reference-research-report"),
    createdAt: z.iso.datetime(),
    release: referenceReleaseSchema,
    context: contextSchema,
    records: z.array(referenceSchema).min(1).max(100_000),
    methods: z.object({
      measurement: z.literal("Category-level median bulk RNA expression"),
      units: z.literal("median TPM"),
      specificity: z.literal(
        "Yanai tau; descriptive tissue-category specificity, not cell-type specificity or safety",
      ),
      missingValues: z.literal(
        "null means not measured, never an imputed zero",
      ),
      summaries: z.literal(
        "Complete records include both all-category and non-cultured-category summaries; export filters do not remove underlying measurements",
      ),
    }),
    limitations: z.array(z.string().max(4096)).min(1).max(1000),
    privacy: z.object({ containsPatientData: z.literal(false) }),
  })
  .strict()
  .superRefine((payload, context) => {
    const genes = payload.records.map((record) => record.gene);
    if (new Set(genes).size !== genes.length)
      context.addIssue({
        code: "custom",
        message: "Report records must have unique gene symbols.",
      });
    if (genes.length > payload.release.coverage.geneCount)
      context.addIssue({
        code: "custom",
        message: "Report exceeds its declared release coverage.",
      });
    if (payload.context.scope === "single_record" && genes.length !== 1)
      context.addIssue({
        code: "custom",
        message: "A single-record export must contain exactly one gene.",
      });
    if (
      payload.context.scope === "complete_release" &&
      genes.length !== payload.release.coverage.geneCount
    )
      context.addIssue({
        code: "custom",
        message: "A complete release export must include every declared gene.",
      });
    if (payload.context.scope === "comparison" && genes.length > 6)
      context.addIssue({
        code: "custom",
        message: "A comparison export supports at most six genes.",
      });
    for (const record of payload.records) {
      if (
        record.status !== "bundled_reference" ||
        record.source !== payload.release.source.declaredName
      )
        context.addIssue({
          code: "custom",
          message:
            "Every record must belong to the declared bundled reference source.",
        });
      if (record.tissues.length !== payload.release.coverage.categoryCount)
        context.addIssue({
          code: "custom",
          message: "Every record must retain complete release categories.",
        });
    }
  });
export type ResearchReportPayload = z.infer<typeof payloadSchema>;
export const researchReportSchema = z
  .object({
    payload: payloadSchema,
    integrity: z
      .object({
        algorithm: z.literal("SHA-256"),
        scope: z.literal("canonical-report-payload"),
        digest: z.string().regex(/^[a-f0-9]{64}$/),
      })
      .strict(),
  })
  .strict();
export type ResearchReport = z.infer<typeof researchReportSchema>;

export function researchReportContext(
  scope: ResearchReportScope,
  route: string,
  query = "",
) {
  // React Router accepts case-insensitive paths and decoded gene parameters.
  // Capture their canonical public route, not a raw path that rejects an
  // otherwise valid record or includes irrelevant URL encoding.
  let normalizedRoute = route.replace(/\/+$/, "") || "/";
  if (normalizedRoute.toLowerCase().startsWith("/targets/")) {
    const gene = decodeURIComponent(normalizedRoute.slice("/targets/".length))
      .trim()
      .toUpperCase();
    if (!/^[A-Z0-9_.-]{1,64}$/.test(gene))
      throw new Error("Invalid gene route for a research report.");
    normalizedRoute = `/targets/${gene}`;
  } else {
    normalizedRoute = normalizedRoute.toLowerCase();
  }
  const parameters: Partial<
    Record<(typeof allowedParameters)[number], string>
  > = {};
  const search = new URLSearchParams(query);
  for (const key of allowedParameters) {
    const value = search.get(key);
    if (value !== null) parameters[key] = value;
  }
  return contextSchema.parse({ scope, route: normalizedRoute, parameters });
}

export async function sha256Canonical(value: unknown) {
  if (!globalThis.crypto?.subtle) {
    throw new Error(
      "Secure SHA-256 is unavailable. Open CellSurf over HTTPS to create or verify a report.",
    );
  }
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonicalJson(value)),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function createResearchReport(
  records: ReferenceRecord[],
  release: ReferenceRelease,
  context: ResearchReportPayload["context"],
  createdAt = new Date().toISOString(),
): Promise<ResearchReport> {
  const payload = payloadSchema.parse({
    schemaVersion: 1,
    kind: "cellsurf-reference-research-report",
    createdAt,
    release,
    context,
    records,
    methods: {
      measurement: "Category-level median bulk RNA expression",
      units: "median TPM",
      specificity:
        "Yanai tau; descriptive tissue-category specificity, not cell-type specificity or safety",
      missingValues: "null means not measured, never an imputed zero",
      summaries:
        "Complete records include both all-category and non-cultured-category summaries; export filters do not remove underlying measurements",
    },
    limitations: Array.from(
      new Set([
        ...release.limitations,
        ...records.map((record) => record.limitations),
        "SHA-256 checks content consistency, not authorship, upstream authenticity, scientific validity, or clinical suitability.",
        "This export contains reference measurements only; no local cohort patient rows or identifiers are included.",
      ]),
    ),
    privacy: { containsPatientData: false },
  });
  return researchReportSchema.parse({
    payload,
    integrity: {
      algorithm: "SHA-256",
      scope: "canonical-report-payload",
      digest: await sha256Canonical(payload),
    },
  });
}

export async function verifyResearchReport(input: unknown) {
  const report = researchReportSchema.parse(input);
  const originalPayload = (input as { payload: unknown }).payload;
  if (canonicalJson(originalPayload) !== canonicalJson(report.payload)) {
    throw new Error(
      "The report contains unsupported or normalized payload fields. Its exact payload cannot be verified.",
    );
  }
  const actualDigest = await sha256Canonical(report.payload);
  return {
    report,
    matches: actualDigest === report.integrity.digest,
    actualDigest,
  };
}

export function downloadResearchReport(
  report: ResearchReport,
  filename = "cellsurf-research-report.json",
) {
  const parsed = researchReportSchema.parse(report);
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(parsed, null, 2) + "\n"], {
      type: "application/json;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
