import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Download, FileJson, LockKeyhole, X } from "lucide-react";
import { analyzeCohort } from "@shared/cohort";
import { comparePair, prioritize } from "@shared/prioritization";
import { downloadText } from "@/lib/download";
import { CohortTable, PairTable, ParetoTable } from "./AnalysisTables";
import {
  aggregateExport,
  LatestCohortReader,
  minimumPatients,
  positiveThreshold,
  PSEUDOCOUNT_TPM,
  SYNTHETIC_TEMPLATE,
  type LocalCohort,
} from "./localAnalysis";
import {
  buttonClassName,
  controlClassName,
  ErrorMessage,
} from "./ScientificUI";

function message(error: unknown) {
  return error instanceof Error
    ? error.message
    : "The analysis could not be completed. Check the input and try again.";
}

export function CohortWorkspace() {
  const reader = useMemo(() => new LatestCohortReader(), []);
  const fileInput = useRef<HTMLInputElement>(null);
  const [local, setLocal] = useState<LocalCohort | null>(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [cutoffInput, setCutoffInput] = useState("10");
  const [minNInput, setMinNInput] = useState("20");
  const [pairA, setPairA] = useState("");
  const [pairB, setPairB] = useState("");
  const cutoff = positiveThreshold(cutoffInput);
  const minN = minimumPatients(minNInput);

  useEffect(() => () => reader.invalidate(), [reader]);

  // Results are derived only from the active source and currently valid inputs.
  // Never keep a previous successful result when the next input is invalid.
  const cohortState = useMemo(() => {
    if (!local || cutoff === null) return { value: null, error: "" };
    try {
      return {
        value: analyzeCohort(local.data, cutoff, PSEUDOCOUNT_TPM),
        error: "",
      };
    } catch (error) {
      return { value: null, error: message(error) };
    }
  }, [local, cutoff]);
  const cohort = cohortState.value;
  const frontierState = useMemo(() => {
    if (!local || !cohort || cutoff === null || minN === null)
      return { value: null, error: "" };
    try {
      return { value: prioritize(local.data, cutoff, minN), error: "" };
    } catch (error) {
      return { value: null, error: message(error) };
    }
  }, [local, cohort, cutoff, minN]);
  const frontier = frontierState.value;
  const genes = cohort?.results.map((row) => row.gene) ?? [];
  const pairSelected = Boolean(pairA || pairB);
  const pairComplete = Boolean(pairA && pairB);
  const pairState = useMemo(() => {
    if (!pairA || !pairB || !local || !cohort || cutoff === null)
      return { value: null, error: "" };
    if (pairA === pairB)
      return {
        value: null,
        error: "Choose two distinct genes for joint detection.",
      };
    const available = new Set(cohort.results.map((row) => row.gene));
    if (!available.has(pairA) || !available.has(pairB)) {
      return {
        value: null,
        error: "Choose genes measured in the current source file.",
      };
    }
    try {
      return {
        value: comparePair(local.data, pairA, pairB, cutoff, cutoff),
        error: "",
      };
    } catch (error) {
      return { value: null, error: message(error) };
    }
  }, [local, cohort, cutoff, pairA, pairB]);
  const pair = pairState.value;
  const canExport = Boolean(
    local && cohort && frontier && (!pairSelected || pair),
  );

  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    // Reset the native value so selecting the same file can retry after an error.
    event.currentTarget.value = "";
    if (!file) return;
    setLocal(null);
    setPairA("");
    setPairB("");
    setFileError("");
    setDownloadError("");
    setReading(true);
    const pending = reader.read(file);
    const token = reader.token;
    try {
      const next = await pending;
      // Also check currency after await: Clear or unmount can occur after the
      // reader resolves but before this final continuation runs.
      if (!next || !reader.isCurrent(token)) return;
      setLocal(next);
      setReading(false);
    } catch (error) {
      if (!reader.isCurrent(token)) return;
      setFileError(message(error));
      setReading(false);
    }
  }

  function clearFile() {
    reader.invalidate();
    setLocal(null);
    setPairA("");
    setPairB("");
    setFileError("");
    setDownloadError("");
    setReading(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  function downloadTemplate() {
    setDownloadError("");
    try {
      downloadText(
        JSON.stringify(SYNTHETIC_TEMPLATE, null, 2) + "\n",
        "cellsurf-SYNTHETIC-example-only.json",
        "application/json",
      );
    } catch {
      setDownloadError(
        "The synthetic example download could not be prepared. Please try again.",
      );
    }
  }

  function exportAnalysis() {
    if (!canExport || !local || !cohort || !frontier || minN === null) return;
    setDownloadError("");
    try {
      const output = aggregateExport({
        cohort,
        frontier,
        pair,
        minN,
        sourceBytes: local.bytes,
      });
      downloadText(
        JSON.stringify(output, null, 2) + "\n",
        "cellsurf-aggregate-analysis.json",
        "application/json",
      );
    } catch {
      setDownloadError(
        "The aggregate download could not be prepared. Please try again.",
      );
    }
  }

  return (
    <section
      id="cohort-analysis"
      aria-labelledby="cohort-heading"
      className="space-y-5 scroll-mt-24"
    >
      <div>
        <p className="eyebrow text-primary">02 / Local analysis</p>
        <h2 id="cohort-heading" className="mt-1 text-xl font-semibold">
          Patient-level cohort comparison
        </h2>
      </div>
      <div className="panel min-w-0 space-y-4 rounded-lg border bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3 rounded-md border border-primary/20 bg-primary/5 p-3">
          <LockKeyhole
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          />
          <p className="text-sm leading-6">
            <strong>No server upload.</strong> Your JSON is read and analyzed in
            this browser tab only. It is not sent to an API or stored in browser
            storage. Use de-identified patient codes; Clear or leaving the
            workspace discards the local input.
          </p>
        </div>
        <p
          id="cohort-file-help"
          className="text-sm leading-6 text-muted-foreground"
        >
          Supply <code>study</code>, <code>release</code>,{" "}
          <code>processing</code>, and <code>rows</code> with{" "}
          <code>patient</code>, <code>group</code> (tumor or normal), uppercase{" "}
          <code>gene</code>, and nonnegative numeric <code>tpm</code>{" "}
          (≤1,000,000 TPM). Use comparable TPM processing, independent patients
          and one observation per patient–gene. Paired designs and duplicate
          observations are rejected. Maximum: 50,000 rows and 10 MB (10,000,000
          bytes).
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-72">
            <label
              htmlFor="cohort-file"
              className="mb-1.5 block text-sm font-medium"
            >
              Load de-identified cohort JSON
            </label>
            <input
              ref={fileInput}
              id="cohort-file"
              type="file"
              accept=".json,application/json"
              onChange={loadFile}
              aria-invalid={Boolean(fileError)}
              aria-describedby={`cohort-file-help cohort-file-status${fileError ? " cohort-file-error" : ""}`}
              className={`${controlClassName} file:mr-3 file:rounded file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:text-sm file:font-medium file:text-primary`}
            />
          </div>
          <button
            type="button"
            className={buttonClassName}
            onClick={clearFile}
            disabled={!local && !reading && !fileError}
          >
            <X aria-hidden="true" className="h-4 w-4" />
            Clear local data
          </button>
          <button
            type="button"
            className={buttonClassName}
            onClick={downloadTemplate}
          >
            <FileJson aria-hidden="true" className="h-4 w-4" />
            Synthetic example only
          </button>
        </div>
        <p
          id="cohort-file-status"
          role="status"
          className="break-words text-sm text-muted-foreground"
        >
          {reading
            ? "Reading and validating the selected file locally…"
            : local
              ? `Loaded locally: ${local.filename} (${local.data.rows.length} observations).`
              : "No cohort file loaded. Choose a JSON file to view descriptive results."}
        </p>
        <p className="text-xs leading-5 text-muted-foreground">
          The downloadable synthetic example contains invented values for two
          patients per group. It is a schema demonstration, not biological
          evidence, and does not meet the default Pareto sample filter.
        </p>
        {fileError && (
          <ErrorMessage id="cohort-file-error">{fileError}</ErrorMessage>
        )}
        <div className="max-w-sm">
          <label
            htmlFor="cohort-cutoff"
            className="mb-1.5 block text-sm font-medium"
          >
            Exploratory detection threshold (TPM)
          </label>
          <input
            id="cohort-cutoff"
            type="number"
            min="0"
            step="any"
            value={cutoffInput}
            onChange={(event) => {
              setCutoffInput(event.target.value);
              setDownloadError("");
            }}
            className={controlClassName}
            aria-invalid={cutoff === null}
            aria-describedby={`cohort-cutoff-help${cutoff === null ? " cohort-cutoff-error" : ""}`}
          />
          <p
            id="cohort-cutoff-help"
            className="mt-1.5 text-xs leading-5 text-muted-foreground"
          >
            Detection means TPM ≥ threshold. Enter a finite value greater than
            zero. Applied to each gene and both genes in pair analysis.
          </p>
        </div>
        {cutoff === null && (
          <ErrorMessage id="cohort-cutoff-error">
            Enter a finite TPM threshold greater than zero. Previous analysis
            results are hidden until this input is valid.
          </ErrorMessage>
        )}
        {cohortState.error && (
          <ErrorMessage id="cohort-analysis-error">
            {cohortState.error}
          </ErrorMessage>
        )}
        {local && (
          <dl className="grid gap-3 rounded-md border bg-muted/20 p-3 text-sm sm:grid-cols-3">
            {[
              { label: "Study", value: local.data.study },
              { label: "Release", value: local.data.release },
              { label: "Processing", value: local.data.processing },
            ].map((item) => (
              <div key={item.label} className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">
                  {item.label} · user supplied
                </dt>
                <dd className="mt-1 break-words [overflow-wrap:anywhere]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {cohort && (
          <div className="space-y-3">
            <h3 className="font-semibold">Per-gene descriptive summaries</h3>
            <p className="text-sm leading-6 text-muted-foreground">
              {cohort.limitations}
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Normal Q95 uses linear interpolation. Log2 contrast = log2[(tumor
              median + 1 TPM) / (normal Q95 + 1 TPM)]. Wilson intervals assume
              independent patients. “Not available” means an undefined statistic
              or missing group, not zero.
            </p>
            <CohortTable analysis={cohort} />
          </div>
        )}
      </div>
      <section
        id="pareto"
        aria-labelledby="pareto-heading"
        className="panel min-w-0 space-y-4 scroll-mt-24 rounded-lg border bg-card p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="eyebrow text-primary">03 / Exploratory comparison</p>
            <h3 id="pareto-heading" className="mt-1 text-lg font-semibold">
              Pareto front
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Maximize the lower Wilson prevalence bound and descriptive log2
              contrast; minimize normal Q95. Non-dominated means no eligible
              gene is at least as favorable on all three objectives and strictly
              more favorable on one. This is not a therapeutic ranking.
            </p>
          </div>
          <div className="w-full sm:w-56">
            <label
              htmlFor="cohort-min-n"
              className="mb-1.5 block text-sm font-medium"
            >
              Minimum observed patients per group
            </label>
            <input
              id="cohort-min-n"
              type="number"
              min="2"
              step="1"
              value={minNInput}
              onChange={(event) => {
                setMinNInput(event.target.value);
                setDownloadError("");
              }}
              className={controlClassName}
              aria-invalid={minN === null}
              aria-describedby={`cohort-min-n-help${minN === null ? " cohort-min-n-error" : ""}`}
            />
            <p
              id="cohort-min-n-help"
              className="mt-1.5 text-xs leading-5 text-muted-foreground"
            >
              Integer ≥2. Default 20; an exploratory eligibility filter, not a
              power calculation.
            </p>
          </div>
        </div>
        {minN === null && (
          <ErrorMessage id="cohort-min-n-error">
            Enter a whole, finite patient count of at least 2. Pareto results
            and aggregate export are unavailable until valid.
          </ErrorMessage>
        )}
        {frontierState.error && (
          <ErrorMessage id="pareto-analysis-error">
            {frontierState.error}
          </ErrorMessage>
        )}
        {frontier ? (
          <>
            <p
              className="rounded-md bg-muted/40 px-3 py-2 text-sm"
              aria-live="polite"
            >
              <strong>
                {
                  frontier.results.filter((row) => row.status === "pareto")
                    .length
                }
              </strong>{" "}
              non-dominated;{" "}
              {
                frontier.results.filter((row) => row.status === "dominated")
                  .length
              }{" "}
              dominated;{" "}
              {
                frontier.results.filter((row) => row.status === "insufficient")
                  .length
              }{" "}
              with insufficient data.
            </p>
            {frontier.results.every((row) => row.status === "insufficient") && (
              <p className="text-sm text-muted-foreground">
                No genes meet the current sample-count and complete-statistic
                requirements. Do not interpret this as absence of expression.
              </p>
            )}
            <ParetoTable frontier={frontier} />
            <p className="text-xs leading-5 text-muted-foreground">
              {frontier.limitations} Small cohorts do not reliably estimate
              population tails.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Load a valid cohort and enter valid analysis settings to view the
            Pareto comparison.
          </p>
        )}
      </section>
      <section
        id="pairs"
        aria-labelledby="pair-heading"
        className="panel min-w-0 space-y-4 scroll-mt-24 rounded-lg border bg-card p-4 sm:p-5"
      >
        <div>
          <p className="eyebrow text-primary">04 / Joint detection</p>
          <h3 id="pair-heading" className="mt-1 text-lg font-semibold">
            Two-gene patient-level analysis
          </h3>
          <p
            id="pair-help"
            className="mt-2 text-sm leading-6 text-muted-foreground"
          >
            Bulk RNA co-detection is not single-cell co-expression or
            surface-protein co-localization. AND = both genes detected; OR = at
            least one. Fractions (0–1) and 95% Wilson intervals use only
            patients with both measurements. Incomplete n includes every
            observed patient missing either or both selected gene measurements;
            missing observations are not negative detections.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {[
            {
              id: "pair-a",
              label: "First gene",
              value: pairA,
              other: pairB,
              set: setPairA,
            },
            {
              id: "pair-b",
              label: "Second gene",
              value: pairB,
              other: pairA,
              set: setPairB,
            },
          ].map((field) => (
            <div key={field.id} className="min-w-0 flex-1 basis-48">
              <label
                htmlFor={field.id}
                className="mb-1.5 block text-sm font-medium"
              >
                {field.label}
              </label>
              <select
                id={field.id}
                value={field.value}
                onChange={(event) => {
                  field.set(event.target.value);
                  setDownloadError("");
                }}
                disabled={!cohort || genes.length < 2}
                aria-invalid={Boolean(pairState.error)}
                aria-describedby={`pair-help${pairState.error ? " pair-analysis-error" : ""}`}
                className={controlClassName}
              >
                <option value="">Select a measured gene</option>
                {genes.map((gene) => (
                  <option
                    key={gene}
                    value={gene}
                    disabled={gene === field.other}
                  >
                    {gene}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <button
            type="button"
            className={buttonClassName}
            onClick={() => {
              setPairA("");
              setPairB("");
            }}
            disabled={!pairSelected}
          >
            Clear pair
          </button>
        </div>
        {pairState.error && (
          <ErrorMessage id="pair-analysis-error">
            {pairState.error}
          </ErrorMessage>
        )}
        {pair ? (
          <>
            <p className="text-sm">
              <strong>
                {pair.geneA} + {pair.geneB}
              </strong>{" "}
              · detection threshold ≥{pair.thresholdA} TPM for each gene
            </p>
            <PairTable pair={pair} />
            <p className="text-xs leading-5 text-muted-foreground">
              {pair.limitations}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {!cohort
              ? "Load a valid cohort to choose a pair."
              : genes.length < 2
                ? "At least two measured genes are needed for a pair comparison."
                : pairSelected && !pairComplete
                  ? "Choose a second distinct gene, or clear the pair selection."
                  : "Select two distinct measured genes to compare joint detection."}
          </p>
        )}
      </section>
      <div className="panel space-y-3 rounded-lg border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h3 className="font-semibold">Reproducible aggregate export</h3>
            <p
              id="aggregate-export-help"
              className="mt-1 text-sm leading-6 text-muted-foreground"
            >
              JSON includes source metadata, current detection threshold, the 1
              TPM pseudocount, minimum n, selected pair and aggregate results.
              No patient rows, patient codes or local file name are included.
              User-supplied metadata can still identify a study: review it
              before sharing.
            </p>
          </div>
          <button
            type="button"
            className={`${buttonClassName} border-primary bg-primary text-primary-foreground hover:bg-primary/90`}
            onClick={exportAnalysis}
            disabled={!canExport}
            aria-describedby="aggregate-export-help aggregate-export-status"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            Aggregate analysis JSON
          </button>
        </div>
        <p
          id="aggregate-export-status"
          className="text-xs text-muted-foreground"
        >
          {canExport
            ? "Ready to export the current analysis. No raw-data export is provided."
            : pairSelected && !pair
              ? "Complete or clear the pair selection and use valid settings before exporting."
              : "Load a valid cohort and use valid threshold and minimum-n settings to enable export."}
        </p>
        {downloadError && (
          <ErrorMessage id="cohort-download-error">
            {downloadError}
          </ErrorMessage>
        )}
      </div>
    </section>
  );
}
