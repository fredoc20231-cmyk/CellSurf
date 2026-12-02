import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { canonicalJson } from "../../shared/reference-integrity";
import { referenceSchema, type ReferenceRecord } from "./reference";
import { referenceReleaseSchema } from "../../shared/reference-release";
import { filterCatalog, readBoundedNumber } from "./catalog";
import type { ResearchReportPayload } from "./researchReport";

export async function fetchReferenceRelease(signal?: AbortSignal) {
  const response = await fetch("/api/reference-release", { signal });
  if (!response.ok) {
    throw new Error(
      `Reference release unavailable (${response.status}). No report was generated.`,
    );
  }
  return referenceReleaseSchema.parse(await response.json());
}

export async function fetchConsistentReportRecords(
  records: ReferenceRecord[],
  releaseId: string,
  signal?: AbortSignal,
  context?: ResearchReportPayload["context"],
) {
  const response = await fetch("/api/evidence", { signal });
  if (!response.ok)
    throw new Error(
      "Reference records are unavailable. No report was generated.",
    );
  if (response.headers.get("X-CellSurf-Reference-Release") !== releaseId)
    throw new Error(
      "The reference release changed during export. Reload the page and retry; no mismatched report was generated.",
    );
  const catalog = z.array(referenceSchema).parse(await response.json());
  const byGene = new Map(catalog.map((record) => [record.gene, record]));
  if (byGene.size !== catalog.length)
    throw new Error("Reference catalog contains duplicate gene identifiers.");
  if (context?.scope === "all_filtered") {
    const parameters = context.parameters;
    const excludeCultured = parameters.cultured === "exclude";
    const tissue = parameters.tissue ?? "";
    const categories = new Set(
      catalog.flatMap((record) =>
        record.tissues
          .filter(
            (item) => !excludeCultured || !item.tissue.startsWith("Cells_"),
          )
          .map((item) => item.tissue),
      ),
    );
    const expected =
      tissue && !categories.has(tissue)
        ? []
        : filterCatalog(catalog, {
            query: (parameters.q ?? "").slice(0, 100),
            tissue,
            minTpm: readBoundedNumber(parameters.tpm ?? null, 0, 0, 1_000_000),
            minTau: readBoundedNumber(parameters.tau ?? null, 0, 0, 1),
            sort: ["gene", "tpm", "tau"].includes(parameters.sort ?? "")
              ? parameters.sort!
              : "gene",
            excludeCultured,
          });
    if (
      canonicalJson(expected) !==
      canonicalJson(records.map((record) => referenceSchema.parse(record)))
    ) {
      throw new Error(
        "The complete filtered result set changed since this view was loaded. Reload before exporting; no matching records were silently omitted.",
      );
    }
  }
  return records.map((record) => {
    const current = byGene.get(record.gene);
    if (
      !current ||
      canonicalJson(current) !== canonicalJson(referenceSchema.parse(record))
    )
      throw new Error(
        "Reference measurements changed since this view was loaded. Reload before exporting.",
      );
    return current;
  });
}

export function useReferenceRelease() {
  return useQuery({
    queryKey: ["reference-release"],
    queryFn: ({ signal }) => fetchReferenceRelease(signal),
    staleTime: 300_000,
    retry: 1,
  });
}
