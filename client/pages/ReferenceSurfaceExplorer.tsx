import { Link, useSearchParams } from "react-router-dom";
import { Download, Filter, Search, X } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { EvidenceAvailability } from "@/components/EvidenceAvailability";
import { ReferenceNotice, ReferenceState } from "@/components/ReferenceState";
import { ResearchReportButton } from "@/components/ResearchReportButton";
import { filterCatalog, readBoundedNumber } from "@/lib/catalog";
import {
  exportReference,
  formatNumber,
  formatTissue,
  useReferenceCatalog,
  type ReferenceRecord,
} from "@/lib/reference";

const PAGE_SIZE = 15;
const COMPARISON_LIMIT = 6;

export default function ReferenceSurfaceExplorer() {
  const catalog = useReferenceCatalog();
  const [params, setParams] = useSearchParams();
  const data = catalog.data ?? [];
  const query = (params.get("q") ?? "").slice(0, 100);
  const tissue = params.get("tissue") ?? "";
  const minTpm = readBoundedNumber(params.get("tpm"), 0, 0, 1_000_000);
  const minTau = readBoundedNumber(params.get("tau"), 0, 0, 1);
  const sort = ["gene", "tpm", "tau"].includes(params.get("sort") ?? "")
    ? params.get("sort")!
    : "gene";
  const excludeCultured = params.get("cultured") === "exclude";
  const selected = Array.from(
    new Set(
      (params.get("selected") ?? "")
        .toUpperCase()
        .split(",")
        .map((gene) => gene.trim())
        .filter(Boolean),
    ),
  );
  const allCategories = Array.from(
    new Set(
      data.flatMap((record) => record.tissues.map((item) => item.tissue)),
    ),
  ).sort((a, b) => a.localeCompare(b));
  const categories = allCategories.filter(
    (category) => !excludeCultured || !category.startsWith("Cells_"),
  );
  const invalidCategory = Boolean(
    data.length && tissue && !categories.includes(tissue),
  );
  // The shared catalog semantics also drive all-filtered report verification.
  const results = invalidCategory
    ? []
    : filterCatalog(data, {
        query,
        tissue,
        minTpm,
        minTau,
        sort,
        excludeCultured,
      });
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(
    pageCount,
    Math.floor(readBoundedNumber(params.get("page"), 1, 1, 100_000)),
  );
  const displayed = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedRecords = selected
    .map((gene) => data.find((record) => record.gene === gene))
    .filter((record): record is ReferenceRecord => Boolean(record));
  const unknownSelected = selected.filter(
    (gene) => !data.some((record) => record.gene === gene),
  );
  const overflow = selected.length > COMPARISON_LIMIT;
  const canCompare =
    selected.length > 0 && !overflow && !unknownSelected.length;
  const unmeasuredRecords = data.filter((record) => record.all.n === 0).length;
  const comparisonParams = new URLSearchParams({ genes: selected.join(",") });
  if (excludeCultured) comparisonParams.set("cultured", "exclude");

  function update(key: string, value: string, resetPage = true) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (resetPage) next.delete("page");
    if (
      key === "cultured" &&
      value === "exclude" &&
      tissue.startsWith("Cells_")
    )
      next.delete("tissue");
    setParams(next, { replace: ["q", "tpm", "tau"].includes(key) });
  }

  function toggle(gene: string) {
    if (selected.includes(gene)) {
      update(
        "selected",
        selected.filter((value) => value !== gene).join(","),
        false,
      );
    } else if (selected.length < COMPARISON_LIMIT) {
      update("selected", [...selected, gene].join(","), false);
    }
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    for (const key of ["q", "tissue", "tpm", "tau", "cultured", "sort", "page"])
      next.delete(key);
    setParams(next);
  }

  return (
    <Layout>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1.5">
            Candidate exploration / bundled bulk RNA
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Surface Explorer
          </h1>
          <p className="mt-2 text-muted-foreground">
            RNA candidate exploration—not a validated surface atlas.
          </p>
        </div>
        <Link
          to="/release"
          className="text-sm font-semibold text-primary underline underline-offset-4"
        >
          Data & quality
        </Link>
      </header>
      <ReferenceNotice />
      <div className="mt-5">
        <ReferenceState
          loading={catalog.isPending}
          error={catalog.error}
          retry={() => void catalog.refetch()}
        />
      </div>
      {!catalog.isPending && !catalog.error && (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            {data.length} bundled gene records · {allCategories.length}{" "}
            reference categories · Human bulk RNA, median TPM.
            {unmeasuredRecords > 0 && (
              <>
                {" "}
                {unmeasuredRecords} records have no measured RNA; these cannot
                pass an expression filter.
              </>
            )}
          </p>
          <div className="grid items-start gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
            <aside
              className="panel min-w-0"
              aria-labelledby="surface-filters-title"
            >
              <h2
                id="surface-filters-title"
                className="mb-4 flex items-center gap-2 font-semibold"
              >
                <Filter className="h-4 w-4 text-primary" aria-hidden="true" />{" "}
                RNA candidate filters
              </h2>
              <form
                role="search"
                aria-label="Surface Explorer gene search"
                className="mb-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  update("q", query.trim());
                }}
              >
                <label
                  htmlFor="surface-query"
                  className="mb-1 block text-sm font-semibold"
                >
                  Gene symbol search
                </label>
                <div className="relative">
                  <Search
                    className="absolute left-3 top-3 h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <input
                    id="surface-query"
                    type="search"
                    className="w-full py-2 pl-9 pr-2 text-sm"
                    value={query}
                    maxLength={100}
                    placeholder="FOLR1, EPCAM…"
                    aria-describedby="surface-query-help"
                    onChange={(event) => update("q", event.target.value)}
                  />
                </div>
                <p
                  id="surface-query-help"
                  className="mt-2 text-xs text-muted-foreground"
                >
                  Partial symbol matches; comma, space or semicolon-separated
                  terms are OR. Results update as you type.
                </p>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full"
                >
                  Search candidates
                </Button>
              </form>
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="surface-category"
                    className="mb-1 block text-sm font-semibold"
                  >
                    Measurement category
                  </label>
                  <select
                    id="surface-category"
                    className="w-full text-sm"
                    value={tissue}
                    onChange={(event) => update("tissue", event.target.value)}
                    aria-invalid={invalidCategory}
                    aria-describedby="surface-category-help"
                  >
                    <option value="">Any category (maximum TPM)</option>
                    {invalidCategory && (
                      <option value={tissue}>
                        Unavailable: {formatTissue(tissue)}
                      </option>
                    )}
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {formatTissue(category)}
                      </option>
                    ))}
                  </select>
                  <p
                    id="surface-category-help"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    Only categories present in the loaded reference; these are
                    not cell-type annotations.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="surface-tpm"
                    className="mb-1 block text-sm font-semibold"
                  >
                    Minimum {tissue ? "category" : "maximum"} TPM
                  </label>
                  <input
                    id="surface-tpm"
                    type="number"
                    className="w-full"
                    min={0}
                    max={1_000_000}
                    step="any"
                    value={minTpm}
                    aria-describedby="surface-tpm-help"
                    onChange={(event) => update("tpm", event.target.value)}
                  />
                  <p
                    id="surface-tpm-help"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    Median TPM, 0–1,000,000. Missing expression never passes;
                    measured zero may pass at 0.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="surface-tau"
                    className="mb-1 block text-sm font-semibold"
                  >
                    Minimum tissue specificity τ
                  </label>
                  <input
                    id="surface-tau"
                    type="number"
                    className="w-full"
                    min={0}
                    max={1}
                    step="any"
                    value={minTau}
                    aria-describedby="surface-tau-help"
                    onChange={(event) => update("tau", event.target.value)}
                  />
                  <p
                    id="surface-tau-help"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    Yanai τ, 0–1. Descriptive RNA category specificity, not
                    surface accessibility or safety. At 0 no τ restriction
                    applies.
                  </p>
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0"
                    checked={excludeCultured}
                    onChange={(event) =>
                      update("cultured", event.target.checked ? "exclude" : "")
                    }
                  />
                  Exclude cultured-cell categories from filters and summary
                  metrics
                </label>
                <p className="text-xs text-muted-foreground">
                  Non-finite URL thresholds use 0; finite thresholds are bounded
                  to the ranges above. All categories remain in exports.
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={clearFilters}
                >
                  Clear search & filters
                </Button>
                <div className="border-t pt-4 text-xs text-muted-foreground">
                  <p className="font-semibold text-foreground">Not evaluated</p>
                  <p className="mt-1">
                    Surface localization, extracellular accessibility, antibody
                    evidence, druggability and clinical suitability are not
                    measured in this release. They cannot be filtered or scored
                    from RNA.
                  </p>
                  <Link
                    to="/docs"
                    className="mt-2 inline-block text-primary underline underline-offset-4"
                  >
                    Methods & evidence boundaries
                  </Link>
                </div>
              </div>
            </aside>
            <section
              className="min-w-0"
              aria-labelledby="surface-results-title"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 id="surface-results-title" className="font-semibold">
                  RNA candidate records
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="surface-sort" className="text-sm">
                    Sort results
                  </label>
                  <select
                    id="surface-sort"
                    className="text-sm"
                    value={sort}
                    onChange={(event) => update("sort", event.target.value)}
                  >
                    <option value="gene">Gene symbol A–Z</option>
                    <option value="tpm">Maximum TPM: high to low</option>
                    <option value="tau">Specificity τ: high to low</option>
                  </select>
                </div>
              </div>
              <p role="status" className="mb-3 text-sm">
                <strong>{results.length}</strong> matching RNA records ·{" "}
                {selected.length} selected across pages and filters
              </p>
              <p className="mb-3 text-xs text-muted-foreground">
                {tissue
                  ? `TPM filter uses ${formatTissue(tissue)}; `
                  : "TPM filter uses the maximum category; "}
                τ and maximum-TPM sorting use{" "}
                {excludeCultured ? "non-cultured" : "all-category"} RNA
                summaries. Higher RNA values are not a surface-marker ranking.
              </p>
              <div className="mb-2 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!results.length}
                  aria-describedby="surface-export-scope"
                  onClick={() =>
                    exportReference(
                      results,
                      "cellsurf-surface-explorer-all-filtered-records.csv",
                    )
                  }
                >
                  <Download className="mr-2 h-4 w-4" aria-hidden="true" />{" "}
                  Export all {results.length} filtered records (CSV)
                </Button>
                <ResearchReportButton
                  records={results}
                  scope="all_filtered"
                  label="All-filtered report (JSON)"
                />
              </div>
              <p
                id="surface-export-scope"
                className="mb-4 text-xs text-muted-foreground"
              >
                All-filtered exports cover every matching record, not only this
                page. CSV and JSON retain complete categories (including
                cultured cells and missing values), source and limitations.
                Selected exports cover the entire explicit selection, even
                outside current filters.
              </p>
              {selected.length > 0 && (
                <section
                  className="mb-4 rounded border border-teal-200 bg-teal-50 p-3 text-sm"
                  aria-labelledby="surface-selection-title"
                >
                  <h3 id="surface-selection-title" className="font-semibold">
                    Selected records: {selected.length} / {COMPARISON_LIMIT} for
                    comparison
                  </h3>
                  <div className="my-2 flex flex-wrap gap-2">
                    {selected.map((gene) => (
                      <button
                        key={gene}
                        className="inline-flex min-h-9 items-center gap-2 rounded border bg-white px-2 font-mono text-primary"
                        aria-label={`Remove ${gene} from selection`}
                        onClick={() => toggle(gene)}
                      >
                        {gene}
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  {overflow && (
                    <p
                      role="alert"
                      className="mb-2 font-semibold text-amber-950"
                    >
                      This URL selects more than six records. Remove records to
                      compare; no selection has been silently truncated. Exports
                      retain all selected records that are available.
                    </p>
                  )}
                  {unknownSelected.length > 0 && (
                    <p role="alert" className="mb-2 text-amber-950">
                      Not in this reference: {unknownSelected.join(", ")}.
                      Remove unavailable records before comparing or exporting
                      selected records; none will be silently omitted.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    {canCompare ? (
                      <Link
                        className="inline-flex min-h-9 items-center px-2 font-semibold text-primary underline underline-offset-4"
                        to={`/compare?${comparisonParams.toString()}`}
                      >
                        Compare selected
                      </Link>
                    ) : (
                      <Button variant="outline" size="sm" disabled>
                        Compare selected
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={
                        !selectedRecords.length ||
                        Boolean(unknownSelected.length)
                      }
                      aria-describedby="surface-export-scope"
                      onClick={() =>
                        exportReference(
                          selectedRecords,
                          "cellsurf-surface-explorer-selected-records.csv",
                        )
                      }
                    >
                      Export selected {selectedRecords.length} records (CSV)
                    </Button>
                    <ResearchReportButton
                      records={unknownSelected.length ? [] : selectedRecords}
                      scope="selected"
                      label="Selected report (JSON)"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => update("selected", "", false)}
                    >
                      Clear selection
                    </Button>
                  </div>
                </section>
              )}
              {invalidCategory ? (
                <div role="alert" className="panel border-amber-200">
                  <h3 className="font-semibold">
                    Requested category is unavailable
                  </h3>
                  <p className="mt-2 text-sm">
                    {formatTissue(tissue)} is not an available category under
                    the current cultured-cell setting. This is an invalid
                    category filter, not a negative biological finding.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => update("tissue", "")}
                  >
                    Clear category filter
                  </Button>
                </div>
              ) : !data.length ? (
                <div className="panel py-8">
                  <h3 className="font-semibold">
                    No records in this bundled reference
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    The request completed without reference data. No RNA
                    candidates can be explored from this response; no substitute
                    measurements are generated.
                  </p>
                </div>
              ) : !results.length ? (
                <div className="panel py-8">
                  <h3 className="font-semibold">
                    No RNA records match these filters
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Try a shorter symbol, another measured category or lower
                    thresholds. This limited bundled reference is not a complete
                    surfaceome; an empty search does not establish absent
                    protein or surface expression.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={clearFilters}
                  >
                    Reset RNA filters
                  </Button>
                </div>
              ) : (
                <>
                  <div
                    className="table-scroll overflow-x-auto rounded border"
                    role="region"
                    aria-label="RNA candidate results table"
                    tabIndex={0}
                  >
                    <table className="scientific-table min-w-[900px]">
                      <caption className="sr-only">
                        RNA candidate records with actual median TPM,
                        descriptive τ, category coverage and declared source.
                        Summary metrics{" "}
                        {excludeCultured ? "exclude" : "include"} cultured
                        cells. Surface evidence is not measured.
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">
                            <span className="sr-only">Select record</span>
                          </th>
                          <th scope="col">Gene record</th>
                          <th scope="col" className="numeric">
                            {tissue ? "Category" : "Maximum"} median TPM
                          </th>
                          <th scope="col" className="numeric">
                            Specificity τ
                          </th>
                          <th scope="col">Maximum RNA category</th>
                          <th scope="col">RNA coverage / missingness</th>
                          <th scope="col">Declared source / evidence gap</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayed.map((record) => {
                          const stats = excludeCultured
                            ? record.normal
                            : record.all;
                          const measurements = record.tissues.filter(
                            (item) =>
                              !excludeCultured ||
                              !item.tissue.startsWith("Cells_"),
                          );
                          const maximum = measurements.find(
                            (item) =>
                              item.tpm !== null && item.tpm === stats.max,
                          )?.tissue;
                          const value = tissue
                            ? record.tissues.find(
                                (item) => item.tissue === tissue,
                              )?.tpm
                            : stats.max;
                          const checked = selected.includes(record.gene);
                          return (
                            <tr key={record.gene} aria-selected={checked}>
                              <td>
                                <input
                                  type="checkbox"
                                  className="h-4 w-4"
                                  checked={checked}
                                  disabled={
                                    !checked &&
                                    selected.length >= COMPARISON_LIMIT
                                  }
                                  aria-label={`Select ${record.gene}`}
                                  aria-describedby="surface-comparison-help"
                                  onChange={() => toggle(record.gene)}
                                />
                              </td>
                              <th
                                scope="row"
                                className="!bg-transparent !text-sm"
                              >
                                <Link
                                  to={`/targets/${encodeURIComponent(record.gene)}`}
                                  className="font-mono font-semibold text-primary underline underline-offset-4"
                                >
                                  {record.gene}
                                </Link>
                                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                  Human · RNA candidate
                                </span>
                              </th>
                              <td className="numeric font-mono">
                                {formatNumber(value, 4)}
                              </td>
                              <td className="numeric font-mono">
                                {formatNumber(stats.tau, 4)}
                              </td>
                              <td>
                                {maximum
                                  ? formatTissue(maximum)
                                  : "Not measured"}
                              </td>
                              <td>
                                <span className="font-mono">
                                  {stats.n} / {measurements.length} measured
                                </span>
                                <span className="mt-1 block text-xs text-muted-foreground">
                                  {measurements.length - stats.n} missing
                                  {excludeCultured ? " (non-cultured)" : ""}
                                </span>
                              </td>
                              <td className="max-w-[260px] break-words text-xs">
                                <span>{record.source}</span>
                                <span className="mt-1 block text-muted-foreground">
                                  {record.status === "bundled_reference"
                                    ? "Bundled RNA reference"
                                    : "RNA not measured"}{" "}
                                  · Surface evidence not measured
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <span>
                      Page {page} of {pageCount} · Records{" "}
                      {(page - 1) * PAGE_SIZE + 1}–
                      {Math.min(page * PAGE_SIZE, results.length)} of{" "}
                      {results.length}
                    </span>
                    <nav
                      aria-label="RNA results pagination"
                      className="flex gap-2"
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => update("page", String(page - 1), false)}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= pageCount}
                        onClick={() => update("page", String(page + 1), false)}
                      >
                        Next
                      </Button>
                    </nav>
                  </div>
                </>
              )}
              <p
                id="surface-comparison-help"
                className="mt-3 text-xs text-muted-foreground"
              >
                Select up to six records for an RNA comparison. Selection
                survives page and filter changes. No combination performance or
                same-cell co-expression is inferred.
              </p>
              <section
                className="mt-6 border-t pt-5"
                aria-labelledby="surface-evidence-title"
              >
                <h2
                  id="surface-evidence-title"
                  className="mb-2 text-lg font-semibold"
                >
                  Evidence availability—not candidate validation
                </h2>
                <p className="mb-3 text-sm text-muted-foreground">
                  Matrix scope: all {data.length} loaded reference records and
                  all underlying categories, independent of the current filters
                  or selection.
                </p>
                <EvidenceAvailability
                  variant="matrix"
                  measurements={data.flatMap((record) => record.tissues)}
                />
                <dl className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm">
                  <dt className="font-semibold text-amber-950">
                    Druggability — not evaluated
                  </dt>
                  <dd className="mt-1 text-amber-950">
                    No supported druggability dataset is loaded. RNA abundance
                    cannot establish target tractability, antibody availability
                    or therapeutic actionability. No druggability or surface
                    score is calculated.
                  </dd>
                </dl>
                <p className="mt-3 text-xs text-muted-foreground">
                  Source warning: the source shown per record is declared
                  provenance, not independently authenticated upstream evidence.
                  Review{" "}
                  <Link to="/release" className="text-primary underline">
                    release checks and limitations
                  </Link>{" "}
                  before reusing these measurements.
                </p>
              </section>
            </section>
          </div>
        </>
      )}
    </Layout>
  );
}
