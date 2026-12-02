import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Download, Filter, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/Layout";
import { EvidenceAvailability } from "@/components/EvidenceAvailability";
import { ReferenceNotice, ReferenceState } from "@/components/ReferenceState";
import { ResearchReportButton } from "@/components/ResearchReportButton";
import {
  exportReference,
  formatNumber,
  formatTissue,
  useReferenceCatalog,
} from "@/lib/reference";
import { filterCatalog, readBoundedNumber } from "@/lib/catalog";

export default function ReferenceDatabase() {
  const catalog = useReferenceCatalog();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const query = (params.get("q") ?? "").slice(0, 100);
  const tissue = params.get("tissue") ?? "";
  const minTpm = readBoundedNumber(params.get("tpm"), 0, 0, 1_000_000);
  const minTau = readBoundedNumber(params.get("tau"), 0, 0, 1);
  const sort = ["gene", "tpm", "tau"].includes(params.get("sort") ?? "")
    ? params.get("sort")!
    : "gene";
  const excludeCultured = params.get("cultured") === "exclude";
  const selected = (params.get("selected") ?? "").split(",").filter(Boolean);
  const data = catalog.data ?? [];
  const allCategories = Array.from(
    new Set(
      data.flatMap((record) => record.tissues.map((item) => item.tissue)),
    ),
  );
  const categories = allCategories.filter(
    (category) => !excludeCultured || !category.startsWith("Cells_"),
  );
  const invalidTissue = Boolean(
    tissue && !categories.includes(tissue) && data.length,
  );
  const results = invalidTissue
    ? []
    : filterCatalog(data, {
        query,
        tissue,
        minTpm,
        minTau,
        sort,
        excludeCultured,
      });
  const pageCount = Math.max(1, Math.ceil(results.length / 15));
  const page = Math.min(
    pageCount,
    Math.floor(readBoundedNumber(params.get("page"), 1, 1, 100_000)),
  );
  const displayed = results.slice((page - 1) * 15, page * 15);
  const selectedRecords = data.filter((record) =>
    selected.includes(record.gene),
  );
  const activeFilters = [
    ...(tissue
      ? [{ key: "tissue", label: `Category: ${formatTissue(tissue)}` }]
      : []),
    ...(minTpm > 0
      ? [{ key: "tpm", label: `TPM ≥ ${formatNumber(minTpm)}` }]
      : []),
    ...(minTau > 0
      ? [{ key: "tau", label: `τ ≥ ${formatNumber(minTau, 4)}` }]
      : []),
    ...(excludeCultured
      ? [{ key: "cultured", label: "Cultured cells excluded" }]
      : []),
  ];

  function update(key: string, value: string, resetPage = true) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (resetPage) next.delete("page");
    if (key === "cultured" && tissue.startsWith("Cells_"))
      next.delete("tissue");
    setParams(next, { replace: key === "q" || key === "tau" || key === "tpm" });
  }
  function toggle(gene: string) {
    const values = selected.includes(gene)
      ? selected.filter((value) => value !== gene)
      : [...selected, gene];
    update("selected", values.join(","), false);
  }

  return (
    <Layout>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1.5">
            Human gene records · Normal-tissue bulk RNA
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Explore marker evidence
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">
            Find gene records, examine normal-tissue RNA profiles, and compare
            the evidence available in this release.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-primary">
          <Link to="/release" className="underline underline-offset-4">
            Data & quality
          </Link>
          <Link to="/evidence" className="flex items-center gap-2">
            Analyze a local cohort{" "}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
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
          <form
            className="research-search mb-4"
            role="search"
            aria-label="Catalog gene search"
            onSubmit={(event) => {
              event.preventDefault();
              update("q", query.trim());
            }}
          >
            <label className="mb-2 block font-semibold" htmlFor="gene-query">
              Gene symbol
            </label>
            <div className="flex flex-wrap gap-2 sm:flex-nowrap">
              <div className="relative w-full min-w-0 flex-1">
                <Search
                  className="absolute left-3 top-3 h-5 w-5 text-primary"
                  aria-hidden="true"
                />
                <input
                  id="gene-query"
                  type="search"
                  value={query}
                  maxLength={100}
                  onChange={(event) => update("q", event.target.value)}
                  className="w-full rounded border py-2.5 pl-10 pr-3"
                  placeholder="FOLR1, EPCAM…"
                  aria-describedby="gene-query-help"
                />
              </div>
              <Button type="submit" className="h-11">
                Search records
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <p id="gene-query-help">
                Partial symbol matches; comma-separated terms are OR. Search
                updates as you type.
              </p>
              <Link
                to="/help"
                className="text-primary underline underline-offset-4"
              >
                Search help
              </Link>
            </div>
          </form>
          <EvidenceAvailability
            variant="compact"
            measurements={data.flatMap((record) => record.tissues)}
          />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>{data.length} bundled genes</span>
            <span>{allCategories.length} reference categories</span>
            <span>Homo sapiens · GTEx v8 · Median TPM</span>
          </div>
          <div className="mt-5 flex flex-col items-start gap-5 lg:flex-row">
            <aside
              id="catalog-filters"
              className={`${filtersOpen ? "block" : "hidden"} panel w-full shrink-0 lg:block lg:w-64`}
              aria-label="Catalog filters"
            >
              <h2 className="mb-4 flex items-center gap-2 font-semibold">
                <Filter className="h-4 w-4 text-primary" aria-hidden="true" />{" "}
                Refine records
              </h2>
              <div className="space-y-5">
                <div>
                  <label
                    className="mb-1 block text-sm font-semibold"
                    htmlFor="tissue-filter"
                  >
                    Measurement category
                  </label>
                  <select
                    id="tissue-filter"
                    className="w-full text-sm"
                    value={tissue}
                    onChange={(event) => update("tissue", event.target.value)}
                  >
                    <option value="">Any category (maximum TPM)</option>
                    {invalidTissue && (
                      <option value={tissue}>Invalid category</option>
                    )}
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {formatTissue(category)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="minimum-tpm"
                    className="mb-1 block text-sm font-semibold"
                  >
                    Minimum {tissue ? "category" : "maximum"} TPM
                  </label>
                  <input
                    id="minimum-tpm"
                    className="w-full"
                    type="number"
                    min={0}
                    max={1_000_000}
                    step={1}
                    value={minTpm}
                    onChange={(event) => update("tpm", event.target.value)}
                  />
                </div>
                <div>
                  <label
                    htmlFor="minimum-tau"
                    className="mb-1 block text-sm font-semibold"
                  >
                    Minimum tissue specificity τ
                  </label>
                  <input
                    id="minimum-tau"
                    className="w-full"
                    type="number"
                    min={0}
                    max={1}
                    step={0.01}
                    value={minTau}
                    onChange={(event) => update("tau", event.target.value)}
                    aria-describedby="minimum-tau-help"
                  />
                  <p
                    id="minimum-tau-help"
                    className="mt-1 text-xs text-muted-foreground"
                  >
                    Descriptive RNA specificity, not cell-type specificity or
                    safety.
                  </p>
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    className="mt-1 h-4 w-4 shrink-0"
                    type="checkbox"
                    checked={excludeCultured}
                    onChange={(event) =>
                      update("cultured", event.target.checked ? "exclude" : "")
                    }
                  />
                  Exclude cultured-cell categories from summary metrics
                </label>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    setParams(
                      selected.length ? { selected: selected.join(",") } : {},
                    )
                  }
                >
                  Clear search & filters
                </Button>
                <div className="border-t pt-4 text-xs leading-relaxed text-muted-foreground">
                  <p className="font-semibold text-foreground">
                    Available in this release
                  </p>
                  <p className="mt-1">
                    Normal-tissue RNA only. Cell-type, CD alias, antibody, and
                    surface-validation filters await independently sourced data.
                  </p>
                  <Link
                    to="/release"
                    className="mt-2 inline-block text-primary underline underline-offset-4"
                  >
                    Review release boundaries
                  </Link>
                </div>
              </div>
            </aside>
            <section
              className="w-full min-w-0 flex-1"
              aria-label="Search results"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    className="lg:hidden"
                    aria-expanded={filtersOpen}
                    aria-controls="catalog-filters"
                    onClick={() => setFiltersOpen(!filtersOpen)}
                  >
                    Filters
                  </Button>
                  <p role="status" className="text-sm">
                    <strong>{results.length}</strong> matching records
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor="result-sort">
                    Sort results
                  </label>
                  <select
                    id="result-sort"
                    value={sort}
                    onChange={(event) => update("sort", event.target.value)}
                    className="text-sm"
                  >
                    <option value="gene">Gene symbol A–Z</option>
                    <option value="tpm">Maximum TPM: high to low</option>
                    <option value="tau">Specificity τ: high to low</option>
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!results.length}
                    aria-describedby="catalog-export-scope"
                    onClick={() =>
                      exportReference(
                        results,
                        "cellsurf-all-filtered-records.csv",
                      )
                    }
                  >
                    <Download className="mr-2 h-4 w-4" aria-hidden="true" />{" "}
                    Export all {results.length} results
                  </Button>
                  <ResearchReportButton
                    records={results}
                    scope="all_filtered"
                    label="All-filtered report (JSON)"
                  />
                </div>
              </div>
              <p
                id="catalog-export-scope"
                className="mb-3 text-xs text-muted-foreground"
              >
                CSV exports include complete category measurements, sources, and
                limitations—not just this page or summary columns.
              </p>
              {query && (
                <div className="mb-3 flex items-center gap-2 text-sm">
                  Query: <code>{query}</code>
                  <button
                    className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-slate-100"
                    onClick={() => update("q", "")}
                    aria-label="Clear gene query"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
              {activeFilters.length > 0 && (
                <div
                  className="mb-3 flex flex-wrap gap-2"
                  aria-label="Active filters"
                >
                  {activeFilters.map((filter) => (
                    <button
                      key={filter.key}
                      className="filter-chip"
                      onClick={() => update(filter.key, "")}
                      aria-label={`Remove filter: ${filter.label}`}
                    >
                      {filter.label}{" "}
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
              {selectedRecords.length > 0 && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded border border-teal-200 bg-teal-50 px-4 py-2 text-sm">
                  <span>{selectedRecords.length} selected across pages</span>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link
                      className="inline-flex min-h-9 items-center font-semibold text-primary underline"
                      to={`/compare?genes=${selectedRecords.map((record) => record.gene).join(",")}`}
                    >
                      Compare selected
                    </Link>
                    <button
                      className="min-h-9 text-primary underline"
                      onClick={() =>
                        exportReference(
                          selectedRecords,
                          "cellsurf-selected-records.csv",
                        )
                      }
                    >
                      Export selected
                    </button>
                    <ResearchReportButton
                      records={selectedRecords}
                      scope="selected"
                      label="Selected report (JSON)"
                    />
                    <button
                      className="min-h-9 text-muted-foreground underline"
                      onClick={() => update("selected", "", false)}
                    >
                      Clear selection
                    </button>
                  </div>
                </div>
              )}
              {invalidTissue ? (
                <div className="panel" role="alert">
                  The requested category is not available. Clear the category
                  filter to continue.
                </div>
              ) : !data.length ? (
                <div className="panel py-10">
                  <h2 className="font-semibold">
                    No records in this bundled reference
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    The request completed without reference records. No
                    measurements or surface evidence are available from this
                    response.
                  </p>
                </div>
              ) : !results.length ? (
                <div className="panel py-10">
                  <h2 className="font-semibold">
                    No records match these filters
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">
                    This is a limited bundled reference, not the complete human
                    surfaceome. Try a shorter gene symbol or clear the
                    descriptive thresholds.
                  </p>
                </div>
              ) : (
                <>
                  <div
                    className="table-scroll rounded-md border"
                    role="region"
                    aria-label="Reference search results table"
                    tabIndex={0}
                  >
                    <table className="scientific-table min-w-[740px]">
                      <caption className="sr-only">
                        Bundled RNA reference records. Summary metrics{" "}
                        {excludeCultured ? "exclude" : "include"} cultured-cell
                        categories.
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">
                            <span className="sr-only">Select</span>
                          </th>
                          <th scope="col">Gene record</th>
                          <th scope="col" className="numeric">
                            {tissue ? "Category" : "Maximum"} TPM
                          </th>
                          <th scope="col" className="numeric">
                            Specificity τ
                          </th>
                          <th scope="col">Maximum expression category</th>
                          <th scope="col">Evidence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayed.map((record) => {
                          const stats = excludeCultured
                            ? record.normal
                            : record.all;
                          const maximum = excludeCultured
                            ? record.tissues.find(
                                (item) =>
                                  !item.tissue.startsWith("Cells_") &&
                                  item.tpm === stats.max,
                              )?.tissue
                            : record.maximumCategory;
                          const value = tissue
                            ? record.tissues.find(
                                (item) => item.tissue === tissue,
                              )?.tpm
                            : stats.max;
                          return (
                            <tr
                              key={record.gene}
                              aria-selected={selected.includes(record.gene)}
                            >
                              <td>
                                <input
                                  type="checkbox"
                                  className="h-4 w-4"
                                  checked={selected.includes(record.gene)}
                                  onChange={() => toggle(record.gene)}
                                  aria-label={`Select ${record.gene}`}
                                />
                              </td>
                              <th
                                scope="row"
                                className="!bg-transparent !text-sm"
                              >
                                <Link
                                  to={`/targets/${encodeURIComponent(record.gene)}`}
                                  className="font-mono font-semibold text-primary underline-offset-4 hover:underline"
                                >
                                  {record.gene}
                                </Link>
                                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                                  Human · bulk RNA
                                </span>
                              </th>
                              <td className="numeric font-mono">
                                {formatNumber(value)}
                              </td>
                              <td className="numeric font-mono">
                                {formatNumber(stats.tau, 4)}
                              </td>
                              <td className="max-w-[240px]">
                                {maximum
                                  ? formatTissue(maximum)
                                  : "Not measured"}
                              </td>
                              <td>
                                <span className="evidence-label">
                                  Bundled reference
                                </span>
                                <span className="mt-1 block text-xs text-muted-foreground">
                                  Surface evidence unavailable
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <span>
                      Page {page} of {pageCount} · {categories.length}{" "}
                      {excludeCultured ? "non-cultured" : "total"} reference
                      categories
                    </span>
                    <nav aria-label="Results pagination" className="flex gap-2">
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
            </section>
          </div>
        </>
      )}
    </Layout>
  );
}
