import { Link, useSearchParams } from "react-router-dom";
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

export default function ReferenceCompare() {
  const catalog = useReferenceCatalog();
  const [params, setParams] = useSearchParams();
  const requested = [
    ...new Set(
      (params.get("genes") ?? "")
        .toUpperCase()
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ];
  const available = catalog.data ?? [];
  const records = requested
    .map((gene) => available.find((record) => record.gene === gene))
    .filter((record): record is NonNullable<typeof record> => Boolean(record));
  const unknown = requested.filter(
    (gene) => !available.some((record) => record.gene === gene),
  );
  const excluded = params.get("cultured") === "exclude";
  const categories =
    available[0]?.tissues
      .filter((item) => !excluded || !item.tissue.startsWith("Cells_"))
      .map((item) => item.tissue) ?? [];
  function select(genes: string[]) {
    const next = new URLSearchParams(params);
    if (genes.length) next.set("genes", genes.join(","));
    else next.delete("genes");
    setParams(next);
  }
  function toggleCultured(value: boolean) {
    const next = new URLSearchParams(params);
    if (value) next.set("cultured", "exclude");
    else next.delete("cultured");
    setParams(next);
  }
  const overflow = records.length > 6;
  return (
    <Layout>
      <p className="eyebrow mb-2">
        Comparative evidence / same reference snapshot
      </p>
      <h1 className="text-3xl font-bold tracking-tight">
        Compare gene evidence
      </h1>
      <p className="mb-5 mt-2 max-w-3xl text-muted-foreground">
        Inspect up to six records side by side. Shared units and source context
        make comparisons readable, not clinically predictive.
      </p>
      <ReferenceNotice />
      <div className="mt-6">
        <ReferenceState
          loading={catalog.isPending}
          error={catalog.error}
          retry={() => void catalog.refetch()}
        />
      </div>
      {!catalog.isPending && !catalog.error && (
        <>
          <section className="panel mt-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="compare-gene" className="text-sm font-semibold">
                  Add a gene
                </label>
                <select
                  id="compare-gene"
                  value=""
                  disabled={records.length >= 6}
                  onChange={(event) => {
                    if (event.target.value)
                      select([...requested, event.target.value]);
                  }}
                >
                  <option value="">Choose record…</option>
                  {available
                    .filter((record) => !requested.includes(record.gene))
                    .map((record) => (
                      <option key={record.gene}>{record.gene}</option>
                    ))}
                </select>
                <span className="text-xs text-muted-foreground">
                  {records.length} / 6 records
                </span>
              </div>
              <Button
                variant="outline"
                disabled={!records.length || overflow}
                onClick={() =>
                  exportReference(records, "cellsurf-comparison-matrix.csv")
                }
              >
                Export selected complete matrix
              </Button>
              <ResearchReportButton
                records={overflow ? [] : records}
                scope="comparison"
                label="Complete-record research report (JSON)"
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {requested.map((gene) => (
                <button
                  key={gene}
                  onClick={() =>
                    select(requested.filter((value) => value !== gene))
                  }
                  className="rounded border bg-slate-50 px-3 py-1 text-sm"
                  aria-label={`Remove ${gene} from comparison`}
                >
                  {gene} <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={excluded}
                onChange={(event) => toggleCultured(event.target.checked)}
                className="h-4 w-4"
              />
              Exclude cultured-cell categories from comparison summaries and
              table
            </label>
            <p className="mt-2 text-xs text-muted-foreground">
              CSV exports retain complete records, including cultured
              categories, with source and limitation fields.
            </p>
          </section>
          {unknown.length > 0 && (
            <p
              role="alert"
              className="mt-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm"
            >
              Not in this reference: {unknown.join(", ")}. Remove unknown
              records or choose a bundled gene.
            </p>
          )}
          {overflow ? (
            <p role="alert" className="panel mt-5">
              This URL requests more than six records. Remove records above to
              continue; no comparison has been silently truncated.
            </p>
          ) : !records.length ? (
            <section className="panel mt-5 py-12">
              <h2 className="text-lg font-semibold">
                Choose records to compare
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Add a gene above or select records in the{" "}
                <Link to="/database" className="text-primary underline">
                  database
                </Link>
                . The comparison is preserved in the URL; it does not include
                private patient data.
              </p>
            </section>
          ) : (
            <>
              <div className="mt-5 overflow-x-auto rounded-md border bg-white">
                <table className="scientific-table">
                  <caption className="px-4 pt-4">
                    Descriptive comparison ·{" "}
                    {excluded ? "excluding" : "including"} cultured-cell
                    categories
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Evidence dimension</th>
                      {records.map((record) => (
                        <th key={record.gene} scope="col">
                          <Link
                            className="font-mono text-primary underline"
                            to={`/targets/${record.gene}`}
                          >
                            {record.gene}
                          </Link>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Source / modality</th>
                      {records.map((record) => (
                        <td key={record.gene}>GTEx v8 bundled · bulk RNA</td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Measured categories</th>
                      {records.map((record) => (
                        <td key={record.gene}>
                          {(excluded ? record.normal : record.all).n}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Maximum median TPM</th>
                      {records.map((record) => (
                        <td key={record.gene} className="font-mono">
                          {formatNumber(
                            (excluded ? record.normal : record.all).max,
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Tissue specificity τ</th>
                      {records.map((record) => (
                        <td key={record.gene} className="font-mono">
                          {formatNumber(
                            (excluded ? record.normal : record.all).tau,
                            4,
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Surface accessibility</th>
                      {records.map((record) => (
                        <td key={record.gene}>
                          <span className="uncertain-label">
                            Not established
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th scope="row">Cell-type / disease specificity</th>
                      {records.map((record) => (
                        <td key={record.gene}>Not measured</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-6 overflow-x-auto rounded-md border bg-white">
                <table className="scientific-table">
                  <caption className="px-4 pt-4">
                    Exact category-level median TPM · no cross-assay
                    normalization
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Reference category</th>
                      {records.map((record) => (
                        <th
                          scope="col"
                          key={record.gene}
                          className="numeric font-mono"
                        >
                          {record.gene}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((category) => (
                      <tr key={category}>
                        <th
                          scope="row"
                          className="!bg-white !font-normal !text-foreground"
                        >
                          {formatTissue(category)}
                        </th>
                        {records.map((record) => (
                          <td key={record.gene} className="numeric font-mono">
                            {formatNumber(
                              record.tissues.find(
                                (item) => item.tissue === category,
                              )?.tpm,
                              4,
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                Bulk category measurements do not establish same-cell
                co-expression, combination specificity, sorting purity, or panel
                performance. Higher τ is not automatically a better surface
                marker.
              </p>
            </>
          )}
        </>
      )}
    </Layout>
  );
}
