import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Download } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { ReferenceNotice, ReferenceState } from "@/components/ReferenceState";
import { ResearchReportButton } from "@/components/ResearchReportButton";
import {
  exportReference,
  formatNumber,
  formatTissue,
  useReferenceCatalog,
} from "@/lib/reference";
import type { ReferenceRecord } from "@/lib/reference";
import {
  domainTicks,
  exactTpm,
  heatmapColor,
  heatmapTextColor,
  mappedFraction,
  MAX_VISUALIZATION_GENES,
  MISSING_COLOR,
  resolveVisualizationControls,
  visualizationDomain,
  visualizationRows,
  visualizationSearchParams,
} from "@/lib/visualizations";
import type {
  VisualizationControls,
  VisualizationDomain,
  VisualizationRow,
} from "@/lib/visualizations";

function NumericLegend({ domain }: { domain: VisualizationDomain }) {
  return (
    <section
      className="mt-4 rounded border bg-slate-50 p-4 text-sm"
      aria-labelledby="visualization-legend"
    >
      <h3 id="visualization-legend" className="font-semibold">
        Numeric mapping & legend
      </h3>
      <p className="mt-2">
        {domain.scale === "linear"
          ? "Linear mapping: bar length and heatmap intensity = TPM / maximum shown TPM."
          : "Log1p mapping: ln(1+TPM), the natural logarithm. Bar length and heatmap intensity = ln(1+TPM) / ln(1+maximum shown TPM)."}{" "}
        One zero-based domain is shared across every shown category and gene; no
        row-wise or gene-wise normalization.
      </p>
      <p className="mt-2">
        Shown maximum:{" "}
        <span className="font-mono">{exactTpm(domain.maxTpm)}</span>{" "}
        {domain.maxTpm !== null && "median TPM"}.
        {domain.scale === "log1p" && domain.maxTpm !== null && (
          <>
            {" "}
            Mapped range: 0 to approximately {formatNumber(
              domain.maxMapped,
              6,
            )}{" "}
            ln(1+TPM).
          </>
        )}
        {domain.maxTpm === 0 &&
          " All observed values are zero: their mapped intensity and bar length are zero, not missing."}
      </p>
      <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-3">
        {domainTicks(domain).map((tick) => (
          <div key={tick.fraction} className="flex items-center gap-2">
            <span
              className="h-5 w-8 shrink-0 rounded-sm border border-slate-300"
              style={{ backgroundColor: heatmapColor(tick.fraction) }}
              aria-hidden="true"
            />
            <span>
              {tick.fraction * 100}% intensity ·{" "}
              {tick.fraction === 0
                ? "0"
                : tick.fraction === 1
                  ? exactTpm(domain.maxTpm ?? 0)
                  : `≈ ${formatNumber(tick.tpm, 4)}`}{" "}
              TPM
              {domain.scale === "log1p" && (
                <span className="block text-xs text-muted-foreground">
                  ≈ {formatNumber(tick.mapped, 4)} ln(1+TPM)
                </span>
              )}
            </span>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <span
            className="h-5 w-8 shrink-0 rounded-sm border border-dashed border-slate-500"
            style={{ backgroundColor: MISSING_COLOR }}
            aria-hidden="true"
          />
          <span>Not measured · gray / text, never zero</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Observed zero is labeled 0 (observed zero), with the lightest teal
        heatmap color and no bar length. Changing scale changes only the visual
        mapping; every displayed value and complete-record export remains actual
        median TPM. Legend intermediate values are approximate; exact observed
        values are in the table.
      </p>
    </section>
  );
}

function ExpressionProfile({
  record,
  rows,
  domain,
}: {
  record: ReferenceRecord;
  rows: VisualizationRow[];
  domain: VisualizationDomain;
}) {
  return (
    <section className="min-w-0" aria-labelledby="profile-title">
      <h2 id="profile-title" className="text-xl font-semibold">
        {record.gene} · RNA expression profile
      </h2>
      <p
        id="profile-description"
        className="mb-3 mt-1 text-sm text-muted-foreground"
      >
        All {rows.length} shown categories in reference order, not ranked or
        clustered. Horizontal bar lengths use the {domain.scale} mapping below.
      </p>
      <div
        className="max-h-[40rem] w-full max-w-full overflow-auto rounded border bg-white p-4 focus-visible:ring-2 focus-visible:ring-primary"
        role="region"
        aria-label={`${record.gene} expression bars; scroll to inspect all categories`}
        aria-describedby="profile-description"
        tabIndex={0}
      >
        <div className="min-w-[600px]">
          <div className="mb-4 grid grid-cols-[14rem_minmax(0,1fr)_8rem] items-end gap-4 border-b pb-3 text-xs text-muted-foreground">
            <span>Reference category</span>
            <div>
              <div className="flex justify-between gap-2 font-mono">
                {domainTicks(domain).map((tick) => (
                  <span key={tick.fraction}>
                    {tick.fraction === 1
                      ? exactTpm(domain.maxTpm ?? 0)
                      : tick.fraction === 0
                        ? "0"
                        : `≈${formatNumber(tick.tpm, 4)}`}
                  </span>
                ))}
              </div>
              <p className="mt-1 text-center">
                {domain.maxTpm === null
                  ? "No observed numeric domain"
                  : domain.maxTpm === 0
                    ? "Median TPM · all observed values are zero"
                    : `Median TPM · ${domain.scale === "log1p" ? "log1p-spaced axis" : "linear axis"}`}
              </p>
            </div>
            <span className="text-right">Actual median TPM</span>
          </div>
          <ul
            className="space-y-3"
            aria-label={`${record.gene} category-level median RNA measurements`}
          >
            {rows.map((row) => {
              const value = row.values[0];
              const fraction = mappedFraction(value, domain);
              return (
                <li
                  key={row.category}
                  className="grid grid-cols-[14rem_minmax(0,1fr)_8rem] items-center gap-4 text-sm"
                >
                  <span>{formatTissue(row.category)}</span>
                  <div
                    className={`h-3 overflow-hidden rounded-sm ${fraction === null ? "border border-dashed border-slate-500 bg-slate-200" : "bg-slate-100"}`}
                    aria-hidden="true"
                  >
                    {fraction !== null && (
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${fraction * 100}%` }}
                      />
                    )}
                  </div>
                  <span className="text-right font-mono tabular-nums">
                    {exactTpm(value)}
                    {value === 0 && (
                      <span className="block font-sans text-xs text-muted-foreground">
                        observed zero
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function ExpressionHeatmap({
  records,
  rows,
  domain,
}: {
  records: ReferenceRecord[];
  rows: VisualizationRow[];
  domain: VisualizationDomain;
}) {
  return (
    <section className="min-w-0" aria-labelledby="heatmap-title">
      <h2 id="heatmap-title" className="text-xl font-semibold">
        RNA expression heatmap
      </h2>
      <p
        id="heatmap-description"
        className="mb-3 mt-1 text-sm text-muted-foreground"
      >
        {records.length} selected genes × {rows.length} shown categories. Colors
        share the same {domain.scale} numeric domain; cells show actual median
        TPM, not transformed values. Reference order, no clustering.
      </p>
      <div
        className="max-h-[40rem] w-full max-w-full overflow-auto rounded border bg-white focus-visible:ring-2 focus-visible:ring-primary"
        role="region"
        aria-label="RNA expression heatmap; scroll horizontally and vertically"
        aria-describedby="heatmap-description"
        tabIndex={0}
      >
        <table
          className="w-full border-collapse text-sm"
          style={{ minWidth: `${240 + records.length * 130}px` }}
        >
          <caption className="p-4 text-left text-xs text-muted-foreground">
            Heatmap values · category-level median TPM · shared numeric legend
            below
          </caption>
          <thead className="sticky top-0 z-10 bg-slate-100">
            <tr>
              <th scope="col" className="border p-3 text-left">
                Reference category
              </th>
              {records.map((record) => (
                <th
                  key={record.gene}
                  scope="col"
                  className="border p-3 text-center font-mono"
                >
                  <Link
                    className="text-primary underline"
                    to={`/targets/${record.gene}`}
                  >
                    {record.gene}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.category}>
                <th
                  scope="row"
                  className="border bg-white p-3 text-left font-normal"
                >
                  {formatTissue(row.category)}
                </th>
                {row.values.map((value, index) => {
                  const fraction = mappedFraction(value, domain);
                  return (
                    <td
                      key={records[index].gene}
                      className="border p-3 text-center font-mono tabular-nums"
                      style={{
                        backgroundColor: heatmapColor(fraction),
                        color: heatmapTextColor(fraction),
                      }}
                    >
                      {exactTpm(value)}
                      {value === 0 && (
                        <span className="block font-sans text-xs">
                          (observed zero)
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ExactMeasurements({
  records,
  rows,
  excluded,
}: {
  records: ReferenceRecord[];
  rows: VisualizationRow[];
  excluded: boolean;
}) {
  return (
    <section className="mt-6 min-w-0" aria-labelledby="exact-values-title">
      <h2 id="exact-values-title" className="mb-3 text-xl font-semibold">
        Exact measurements · table alternative
      </h2>
      <div
        className="max-h-[40rem] w-full max-w-full overflow-auto rounded border bg-white focus-visible:ring-2 focus-visible:ring-primary"
        role="region"
        aria-label="Exact shown category measurements; scroll to inspect every value"
        tabIndex={0}
      >
        <table
          className="scientific-table"
          style={{ minWidth: `${320 + records.length * 130}px` }}
        >
          <caption className="px-4 pt-4">
            Exact category-level median TPM ·{" "}
            {excluded ? "excluding" : "including"} cultured-cell categories ·
            unrounded numeric values
          </caption>
          <thead className="sticky top-0 z-10">
            <tr>
              <th scope="col">Reference category</th>
              <th scope="col">Category type</th>
              {records.map((record) => (
                <th key={record.gene} scope="col" className="numeric font-mono">
                  {record.gene} · median TPM
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.category}>
                <th
                  scope="row"
                  className="!bg-white !font-normal !text-foreground"
                >
                  {formatTissue(row.category)}
                </th>
                <td className="text-xs text-muted-foreground">
                  {row.category.startsWith("Cells_")
                    ? "Cultured cells"
                    : "Tissue category"}
                </td>
                {row.values.map((value, index) => (
                  <td key={records[index].gene} className="numeric font-mono">
                    {exactTpm(value)}
                    {value === 0 && (
                      <span className="ml-1 font-sans text-xs">
                        (observed zero)
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ReferenceVisualizations() {
  const catalog = useReferenceCatalog();
  const [params, setParams] = useSearchParams();
  const { controls, errors, records, available } = resolveVisualizationControls(
    params,
    catalog.data ?? [],
  );
  const ready = !catalog.isPending && !catalog.error;
  const rows = visualizationRows(records, controls.excludeCultured);
  const domain = visualizationDomain(
    rows.flatMap((row) => row.values),
    controls.scale,
  );
  const canExport = ready && records.length > 0 && errors.length === 0;

  // Record derived defaults explicitly so a shared URL/report identifies the same gene and view.
  const canonicalSearch = visualizationSearchParams(
    params,
    controls,
  ).toString();
  const currentSearch = params.toString();
  useEffect(() => {
    if (
      ready &&
      available.length > 0 &&
      errors.length === 0 &&
      canonicalSearch !== currentSearch
    ) {
      setParams(new URLSearchParams(canonicalSearch), { replace: true });
    }
  }, [
    ready,
    available.length,
    errors.length,
    canonicalSearch,
    currentSearch,
    setParams,
  ]);

  function change(patch: Partial<VisualizationControls>) {
    setParams(visualizationSearchParams(params, { ...controls, ...patch }));
  }

  return (
    <Layout>
      <div className="min-w-0 max-w-full">
        <p className="eyebrow mb-2">Measured expression / bundled reference</p>
        <h1 className="text-3xl font-bold tracking-tight">Visualizations</h1>
        <p className="mb-5 mt-2 max-w-3xl text-muted-foreground">
          Explore one RNA expression profile or compare up to six genes in a
          heatmap. Every mark comes from the validated bundled reference
          catalog, not a simulated atlas.
        </p>
        <ReferenceNotice />
        <nav
          aria-label="Visualization research resources"
          className="my-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-primary"
        >
          <Link to="/database" className="underline underline-offset-4">
            Database
          </Link>
          <Link
            to={
              canExport
                ? `/compare?genes=${records.map((record) => record.gene).join(",")}&cultured=${controls.excludeCultured ? "exclude" : "include"}`
                : "/compare"
            }
            className="underline underline-offset-4"
          >
            Compare records
          </Link>
          <Link to="/docs" className="underline underline-offset-4">
            Methods & limitations
          </Link>
          <Link to="/release" className="underline underline-offset-4">
            Data & quality
          </Link>
        </nav>
        <ReferenceState
          loading={catalog.isPending}
          error={catalog.error}
          retry={() => void catalog.refetch()}
        />
        {ready && available.length === 0 && (
          <section className="panel mt-5" role="status">
            <h2 className="text-lg font-semibold">
              No bundled RNA records available
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The catalog loaded successfully but contains no bundled reference
              records. No substitute data or zero-valued profiles are generated.
            </p>
          </section>
        )}
        {ready && available.length > 0 && (
          <>
            <section
              className="panel mb-6"
              aria-labelledby="visualization-controls-title"
            >
              <h2
                id="visualization-controls-title"
                className="mb-4 text-lg font-semibold"
              >
                Configure the view
              </h2>
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label
                    className="mb-1 block text-sm font-semibold"
                    htmlFor="visualization-view"
                  >
                    View
                  </label>
                  <select
                    id="visualization-view"
                    value={controls.view}
                    onChange={(event) =>
                      change({
                        view: event.target
                          .value as VisualizationControls["view"],
                      })
                    }
                  >
                    <option value="profile">Single-gene profile</option>
                    <option value="heatmap">
                      Heatmap comparison (up to 6)
                    </option>
                  </select>
                </div>
                <div>
                  <label
                    className="mb-1 block text-sm font-semibold"
                    htmlFor="visualization-gene"
                  >
                    {controls.view === "profile" ? "Gene" : "Add a gene"}
                  </label>
                  <select
                    id="visualization-gene"
                    value={
                      controls.view === "profile" &&
                      controls.genes.length === 1 &&
                      available.some(
                        (record) => record.gene === controls.genes[0],
                      )
                        ? controls.genes[0]
                        : ""
                    }
                    disabled={
                      controls.view === "heatmap" &&
                      controls.genes.length >= MAX_VISUALIZATION_GENES
                    }
                    onChange={(event) => {
                      if (event.target.value)
                        change({
                          genes:
                            controls.view === "profile"
                              ? [event.target.value]
                              : [...controls.genes, event.target.value],
                        });
                    }}
                  >
                    <option value="">Choose bundled record…</option>
                    {available
                      .filter(
                        (record) =>
                          controls.view === "profile" ||
                          !controls.genes.includes(record.gene),
                      )
                      .map((record) => (
                        <option key={record.gene} value={record.gene}>
                          {record.gene}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label
                    className="mb-1 block text-sm font-semibold"
                    htmlFor="visualization-scale"
                  >
                    Numeric scale
                  </label>
                  <select
                    id="visualization-scale"
                    value={controls.scale}
                    onChange={(event) =>
                      change({
                        scale: event.target
                          .value as VisualizationControls["scale"],
                      })
                    }
                  >
                    <option value="linear">Linear TPM</option>
                    <option value="log1p">Log1p · ln(1+TPM)</option>
                  </select>
                </div>
                <p className="pb-2 text-xs text-muted-foreground">
                  {controls.genes.length} /{" "}
                  {controls.view === "profile" ? 1 : 6} selected genes
                </p>
              </div>
              <div
                className="mt-4 flex flex-wrap gap-2"
                aria-label="Selected genes"
              >
                {controls.genes.map((gene) => (
                  <button
                    key={gene}
                    type="button"
                    className="rounded border bg-slate-50 px-3 py-2 text-sm"
                    aria-label={`Remove ${gene} from visualization`}
                    onClick={() =>
                      change({
                        genes: controls.genes.filter((item) => item !== gene),
                      })
                    }
                  >
                    {gene} <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={controls.excludeCultured}
                  onChange={(event) =>
                    change({ excludeCultured: event.target.checked })
                  }
                />
                Exclude cultured-cell categories from plots and exact table only
              </label>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
                <Button
                  variant="outline"
                  disabled={!canExport}
                  onClick={() =>
                    exportReference(
                      records,
                      "cellsurf-visualizations-complete-records.csv",
                    )
                  }
                >
                  <Download className="mr-2 h-4 w-4" aria-hidden="true" />{" "}
                  Export selected complete records (CSV)
                </Button>
                <ResearchReportButton
                  records={canExport ? records : []}
                  scope={
                    controls.view === "heatmap" ? "comparison" : "selected"
                  }
                  label="Complete-record research report (JSON)"
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                CSV and JSON exports retain all categories for every selected
                record, including cultured and missing categories, plus source
                and limitations. View settings are URL-restorable; JSON reports
                capture the view context. No private cohort data is used.
              </p>
            </section>
            {errors.length > 0 ? (
              <section
                className="panel border-amber-200 bg-amber-50"
                role="alert"
              >
                <h2 className="text-lg font-semibold">
                  Invalid visualization request
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
                <p className="mt-3 text-sm">
                  No plot or partial export is produced until the request is
                  corrected.
                </p>
              </section>
            ) : records.length === 0 ? (
              <section className="panel" role="status">
                <h2 className="text-lg font-semibold">
                  Choose a gene to visualize
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Select a bundled record above. An empty selection is not
                  missing measurement data.
                </p>
              </section>
            ) : (
              <>
                <section
                  className="evidence-scope mb-5"
                  aria-label="Shown measurement context"
                >
                  <p className="text-sm">
                    <strong>
                      Homo sapiens · category-level median bulk RNA · median TPM
                    </strong>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {rows.length} shown categories · {domain.measured} observed
                    measurements ({domain.zeros} observed zeros) ·{" "}
                    {domain.missing} not measured.{" "}
                    {controls.excludeCultured
                      ? "Cultured-cell categories excluded from this view."
                      : "Cultured-cell categories included."}{" "}
                    Counts apply to the shown gene-category cells, not
                    individual samples.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {records.map((record) => (
                      <Link
                        key={record.gene}
                        className="font-mono text-primary underline"
                        to={`/targets/${record.gene}`}
                      >
                        Open {record.gene} record
                      </Link>
                    ))}
                  </div>
                </section>
                {rows.length === 0 ? (
                  <section className="panel" role="status">
                    <h2 className="text-lg font-semibold">
                      No categories remain in this view
                    </h2>
                    <p className="mt-2 text-sm">
                      Include cultured categories to inspect the selected
                      records. Complete-record exports remain available.
                    </p>
                  </section>
                ) : (
                  <>
                    {domain.measured === 0 && (
                      <p
                        className="mb-4 rounded border border-slate-300 bg-slate-50 p-4 text-sm"
                        role="status"
                      >
                        No measured RNA values in the shown categories. Gray
                        cells and “Not measured” text represent missing
                        observations, not zeros; complete records remain
                        exportable.
                      </p>
                    )}
                    {controls.view === "profile" ? (
                      <ExpressionProfile
                        record={records[0]}
                        rows={rows}
                        domain={domain}
                      />
                    ) : (
                      <ExpressionHeatmap
                        records={records}
                        rows={rows}
                        domain={domain}
                      />
                    )}
                    <NumericLegend domain={domain} />
                    <ExactMeasurements
                      records={records}
                      rows={rows}
                      excluded={controls.excludeCultured}
                    />
                  </>
                )}
                <section
                  className="panel mt-6"
                  aria-labelledby="visualization-source-title"
                >
                  <h2
                    id="visualization-source-title"
                    className="text-lg font-semibold"
                  >
                    Source & interpretation
                  </h2>
                  <dl className="mt-3 space-y-3 text-sm">
                    {[...new Set(records.map((record) => record.source))].map(
                      (source) => (
                        <div key={source}>
                          <dt className="font-semibold">Declared source</dt>
                          <dd className="mt-1">{source}</dd>
                        </div>
                      ),
                    )}
                  </dl>
                  <p className="mt-3 text-sm text-muted-foreground">
                    These are tissue-category medians, not cell-level
                    distributions. The display transform does not re-estimate
                    expression or normalize across assays. Bulk RNA comparisons
                    do not establish same-cell co-expression, protein abundance,
                    membrane localization, extracellular accessibility, marker
                    specificity or clinical suitability. No UMAP or clustering
                    is inferred.
                  </p>
                  {[
                    ...new Set(records.map((record) => record.limitations)),
                  ].map((limitation) => (
                    <p
                      key={limitation}
                      className="mt-2 text-xs text-muted-foreground"
                    >
                      {limitation}
                    </p>
                  ))}
                  <Link
                    to="/docs"
                    className="mt-3 inline-block text-sm text-primary underline underline-offset-4"
                  >
                    Read measurement methods and scientific-release limits
                  </Link>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
