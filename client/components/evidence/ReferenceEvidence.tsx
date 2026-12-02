import { useMemo, useState } from "react";
import { Download, SlidersHorizontal } from "lucide-react";
import { evidenceCatalog, profile, sensitivity } from "@shared/evidence";
import { downloadText } from "@/lib/download";
import {
  buttonClassName,
  controlClassName,
  ErrorMessage,
  formatNumber,
  Metric,
  TableFrame,
} from "./ScientificUI";

const catalog = evidenceCatalog();

function nonnegative(value: string): number | null {
  if (!value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function csvCell(value: string | number | null) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function ReferenceEvidence() {
  const [gene, setGene] = useState("FOLR1");
  const [tauInput, setTauInput] = useState("0.9");
  const [tpmInput, setTpmInput] = useState("50");
  const [downloadError, setDownloadError] = useState("");
  const selected = useMemo(() => profile(gene), [gene]);
  const tau = nonnegative(tauInput);
  const tpm = nonnegative(tpmInput);
  const tauValid = tau !== null && tau <= 1;
  const thresholds = tauValid && tpm !== null ? sensitivity(tau, tpm) : null;
  const matching = thresholds
    ? catalog.filter(
        (item) =>
          item.all.tau !== null &&
          item.all.tau >= thresholds.tauMin &&
          item.all.max !== null &&
          item.all.max >= thresholds.tpmMin,
      )
    : [];

  function downloadReference() {
    setDownloadError("");
    try {
      const rows = [
        "gene,tissue,median_TPM,status",
        ...catalog.flatMap((item) =>
          item.tissues.map((tissue) =>
            [item.gene, tissue.tissue, tissue.tpm, item.status]
              .map(csvCell)
              .join(","),
          ),
        ),
      ];
      downloadText(
        rows.join("\n") + "\n",
        "cellsurf-gtex-v8-reference.csv",
        "text/csv;charset=utf-8",
      );
    } catch {
      setDownloadError(
        "The reference download could not be prepared. Please try again.",
      );
    }
  }

  return (
    <section
      id="reference"
      aria-labelledby="reference-heading"
      className="space-y-5 scroll-mt-24"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow text-primary">01 / Bundled reference</p>
          <h2 id="reference-heading" className="mt-1 text-xl font-semibold">
            Normal-tissue RNA evidence
          </h2>
        </div>
        <button
          type="button"
          onClick={downloadReference}
          className={buttonClassName}
        >
          <Download aria-hidden="true" className="h-4 w-4" />
          Reference matrix CSV
        </button>
      </div>
      {downloadError && (
        <ErrorMessage id="reference-download-error">
          {downloadError}
        </ErrorMessage>
      )}
      <div className="panel min-w-0 space-y-5 rounded-lg border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl min-w-0">
            <p className="break-words text-sm leading-6">
              <span className="font-medium">Source:</span> {selected.source}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Bundled snapshot; not independently authenticated against
              upstream. Values are tissue-category median TPM, not patient-level
              observations. Blank CSV measurements indicate missing data, not
              zero.
            </p>
          </div>
          <div className="w-full sm:w-48">
            <label
              htmlFor="reference-gene"
              className="mb-1.5 block text-sm font-medium"
            >
              Reference gene
            </label>
            <select
              id="reference-gene"
              className={controlClassName}
              value={gene}
              onChange={(event) => setGene(event.target.value)}
            >
              {catalog.map((item) => (
                <option key={item.gene} value={item.gene}>
                  {item.gene}
                </option>
              ))}
            </select>
          </div>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Measured categories"
            value={`${selected.all.n} / ${selected.tissues.length}`}
            detail="Includes cultured-cell categories"
          />
          <Metric
            label="Maximum category median"
            value={`${formatNumber(selected.all.max)} TPM`}
            detail={
              selected.maximumCategory?.replace(/_/g, " ") ??
              "Category not available"
            }
          />
          <Metric
            label="Yanai τ · all categories"
            value={formatNumber(selected.all.tau, 4)}
            detail="Dimensionless; 0 broadly distributed, 1 restricted"
          />
          <Metric
            label="Yanai τ · without cultured cells"
            value={formatNumber(selected.normal.tau, 4)}
            detail={`${selected.normal.n} measured categories; Cells_ excluded`}
          />
        </dl>
        <details className="rounded-md border">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            View {gene} tissue-category measurements ({selected.tissues.length}{" "}
            categories)
          </summary>
          <div className="px-3 pb-3">
            <TableFrame
              label={`${gene} tissue-category RNA measurements; scroll horizontally if needed`}
            >
              <table className="scientific-table w-full min-w-[360px] text-sm">
                <caption className="sr-only">
                  {gene}: bundled normal-tissue median TPM. Missing values are
                  not zero.
                </caption>
                <thead>
                  <tr>
                    <th scope="col" className="text-left">
                      Tissue category
                    </th>
                    <th scope="col" className="text-right">
                      Median TPM
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selected.tissues.map((tissue) => (
                    <tr key={tissue.tissue}>
                      <th
                        scope="row"
                        className="break-words text-left font-normal"
                      >
                        {tissue.tissue.replace(/_/g, " ")}
                      </th>
                      <td className="text-right tabular-nums">
                        {formatNumber(tissue.tpm)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableFrame>
          </div>
        </details>
      </div>
      <div className="panel space-y-4 rounded-lg border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            aria-hidden="true"
            className="h-4 w-4 text-primary"
          />
          <h3 className="font-semibold">Reference threshold sensitivity</h3>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          Explore category specificity (τ) and maximum category median TPM
          across the bundled genes. These reference filters are separate from
          the cohort detection threshold below.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reference-tau"
              className="mb-1.5 block text-sm font-medium"
            >
              Minimum Yanai τ (0–1; unitless)
            </label>
            <input
              id="reference-tau"
              type="number"
              min="0"
              max="1"
              step="any"
              value={tauInput}
              onChange={(event) => setTauInput(event.target.value)}
              className={controlClassName}
              aria-invalid={!tauValid}
              aria-describedby={!tauValid ? "reference-tau-error" : undefined}
            />
            {!tauValid && (
              <div className="mt-2">
                <ErrorMessage id="reference-tau-error">
                  Enter a finite τ between 0 and 1.
                </ErrorMessage>
              </div>
            )}
          </div>
          <div>
            <label
              htmlFor="reference-tpm"
              className="mb-1.5 block text-sm font-medium"
            >
              Minimum maximum category median (TPM)
            </label>
            <input
              id="reference-tpm"
              type="number"
              min="0"
              step="any"
              value={tpmInput}
              onChange={(event) => setTpmInput(event.target.value)}
              className={controlClassName}
              aria-invalid={tpm === null}
              aria-describedby={
                tpm === null ? "reference-tpm-error" : undefined
              }
            />
            {tpm === null && (
              <div className="mt-2">
                <ErrorMessage id="reference-tpm-error">
                  Enter a finite TPM value of zero or greater.
                </ErrorMessage>
              </div>
            )}
          </div>
        </div>
        <div
          aria-live="polite"
          className="rounded-md bg-muted/40 px-4 py-3 text-sm"
        >
          {thresholds ? (
            <>
              <p>
                <strong>
                  {thresholds.aboveBoth} / {thresholds.total}
                </strong>{" "}
                bundled genes meet both filters; {thresholds.eligible} meet the
                τ filter alone.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {thresholds.interpretation} Undefined τ is excluded.
              </p>
              {matching.length > 0 ? (
                <div
                  className="mt-3 flex flex-wrap gap-2"
                  aria-label="Genes meeting both reference filters"
                >
                  {matching.map((item) => (
                    <button
                      key={item.gene}
                      type="button"
                      onClick={() => setGene(item.gene)}
                      aria-label={`View ${item.gene} reference profile`}
                      className="rounded border bg-background px-2 py-1 text-xs font-medium text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {item.gene}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2">
                  No bundled genes meet both current filters.
                </p>
              )}
            </>
          ) : (
            <p>
              Threshold results are unavailable until both inputs are valid.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
