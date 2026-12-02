import { z } from "zod";
import { useQuery } from "@tanstack/react-query";

const summarySchema = z.object({
  n: z.number().int().nonnegative(),
  max: z.number().finite().nonnegative().nullable(),
  tau: z.number().finite().min(0).max(1).nullable(),
});
export const referenceSchema = z.object({
  gene: z.string(),
  status: z.enum(["bundled_reference", "missing"]),
  source: z.string(),
  units: z.string(),
  tissues: z.array(
    z.object({
      tissue: z.string(),
      tpm: z.number().finite().nonnegative().nullable(),
    }),
  ),
  all: summarySchema,
  normal: summarySchema,
  maximumCategory: z.string().nullable(),
  limitations: z.string(),
});
export type ReferenceRecord = z.infer<typeof referenceSchema>;

async function getJson(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal });
  if (!response.ok)
    throw new Error(
      response.status === 404
        ? "Record not present in this reference release."
        : `Reference API unavailable (${response.status}). Please retry.`,
    );
  return response.json();
}

export function useReferenceCatalog() {
  return useQuery({
    queryKey: ["reference-catalog"],
    queryFn: async ({ signal }) =>
      z.array(referenceSchema).parse(await getJson("/api/evidence", signal)),
    staleTime: 300_000,
    retry: 1,
  });
}
export function useReferenceRecord(gene: string) {
  return useQuery({
    queryKey: ["reference-record", gene],
    queryFn: async ({ signal }) =>
      referenceSchema.parse(
        await getJson(`/api/evidence/${encodeURIComponent(gene)}`, signal),
      ),
    enabled: Boolean(gene),
    staleTime: 300_000,
    retry: 1,
  });
}
export const formatTissue = (value: string) => value.replace(/_/g, " ");
export const formatNumber = (value: number | null | undefined, digits = 2) =>
  value === null || value === undefined
    ? "Not measured"
    : value.toLocaleString("en-US", { maximumFractionDigits: digits });

export function csvCell(value: string | number | null) {
  const text = value === null ? "" : String(value);
  // Neutralize spreadsheet formulas in text fields; numeric values remain numbers.
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}
export function exportReference(
  records: ReferenceRecord[],
  filename = "cellsurf-reference.csv",
) {
  const rows = [
    [
      "gene",
      "category",
      "median_TPM",
      "evidence_status",
      "source",
      "limitations",
    ],
    ...records.flatMap((record) =>
      record.tissues.map((tissue) => [
        record.gene,
        tissue.tissue,
        tissue.tpm,
        record.status,
        record.source,
        record.limitations,
      ]),
    ),
  ];
  const url = URL.createObjectURL(
    new Blob([rows.map((row) => row.map(csvCell).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
