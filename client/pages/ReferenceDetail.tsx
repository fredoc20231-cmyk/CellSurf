import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { ReferenceNotice, ReferenceState } from "@/components/ReferenceState";
import {
  exportReference,
  formatNumber,
  formatTissue,
  useReferenceRecord,
} from "@/lib/reference";

export default function ReferenceDetail() {
  const gene = (useParams().geneId ?? "").trim().toUpperCase();
  const validGene = /^[A-Z0-9_.-]{1,64}$/.test(gene);
  const query = useReferenceRecord(gene);
  const record = query.data;
  const top =
    record?.tissues
      .filter((item) => item.tpm !== null)
      .sort((a, b) => b.tpm! - a.tpm!)
      .slice(0, 12) ?? [];
  return (
    <Layout>
      <Link
        to="/database"
        className="mb-5 inline-flex items-center gap-2 text-sm text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Marker records
      </Link>
      <ReferenceState
        loading={validGene && query.isPending}
        error={validGene ? query.error : undefined}
        retry={() => void query.refetch()}
      />
      {!validGene && (
        <div className="panel" role="alert">
          <h1 className="text-xl font-semibold">Invalid gene identifier</h1>
          <p className="mt-2 text-sm">
            Use a gene symbol of 1–64 letters, digits, dots, underscores or
            hyphens.
          </p>
        </div>
      )}
      {validGene && record && !query.error && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow mb-2">Reference record / Homo sapiens</p>
              <h1 className="font-mono text-4xl font-semibold">
                {record.gene}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Gene-symbol-keyed record · GTEx v8 bundled RNA snapshot
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  exportReference(
                    [record],
                    `cellsurf-${record.gene}-gtex-v8.csv`,
                  )
                }
              >
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                Export record
              </Button>
              <Button asChild>
                <Link to={`/compare?genes=${record.gene}`}>
                  Add to comparison
                </Link>
              </Button>
            </div>
          </div>
          <ReferenceNotice />
          <nav
            aria-label="Record sections"
            className="my-6 flex flex-wrap gap-5 border-b pb-3 text-sm font-semibold text-primary"
          >
            <a href="#overview">Overview</a>
            <a href="#expression">RNA expression</a>
            <a href="#record-provenance">Provenance</a>
            <a href="#missing-evidence">Evidence gaps</a>
          </nav>
          <section id="overview" className="panel">
            <h2 className="mb-4 text-xl font-semibold">Evidence overview</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Measured categories
                </p>
                <p className="mt-1 text-2xl font-semibold">{record.all.n}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Maximum median TPM
                </p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatNumber(record.all.max)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {record.maximumCategory &&
                    formatTissue(record.maximumCategory)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Yanai tissue specificity τ
                </p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatNumber(record.all.tau, 4)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  All reference categories
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  τ excluding cultured cells
                </p>
                <p className="mt-1 text-2xl font-semibold">
                  {formatNumber(record.normal.tau, 4)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {record.normal.n} measured categories
                </p>
              </div>
            </div>
            <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
              These are descriptive summaries of category-level median RNA
              expression. They do not establish cell-surface localization,
              extracellular accessibility, or population-level safety.
            </p>
          </section>
          <section
            id="expression"
            className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]"
          >
            <div className="panel">
              <h2 className="text-xl font-semibold">
                Highest measured categories
              </h2>
              <p className="mb-5 mt-1 text-xs text-muted-foreground">
                Median TPM. Bars are linearly scaled to this record's maximum;
                cultured categories are included.
              </p>
              <div
                className="space-y-3"
                role="img"
                aria-label={`Top 12 measured RNA categories for ${record.gene}; exact measurements are in the complete table.`}
              >
                {top.map((item) => (
                  <div key={item.tissue}>
                    <div className="mb-1 flex justify-between gap-3 text-xs">
                      <span>{formatTissue(item.tissue)}</span>
                      <span className="font-mono">
                        {formatNumber(item.tpm)}
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-100">
                      <div
                        className="h-2 rounded bg-primary"
                        style={{
                          width: `${record.all.max && item.tpm !== null ? (item.tpm / record.all.max) * 100 : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto rounded-md border bg-white">
              <table className="scientific-table">
                <caption className="px-4 pt-4">
                  Complete category measurements · median TPM
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col" className="numeric">
                      Median TPM
                    </th>
                    <th scope="col">Sample category</th>
                  </tr>
                </thead>
                <tbody>
                  {record.tissues.map((item) => (
                    <tr key={item.tissue}>
                      <th
                        scope="row"
                        className="!bg-white !font-normal !text-foreground"
                      >
                        {formatTissue(item.tissue)}
                      </th>
                      <td className="numeric font-mono">
                        {formatNumber(item.tpm, 4)}
                      </td>
                      <td className="text-xs text-muted-foreground">
                        {item.tissue.startsWith("Cells_")
                          ? "Cultured cells"
                          : "Tissue category"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section id="record-provenance" className="panel mt-6">
            <h2 className="text-xl font-semibold">
              Provenance & external lookup
            </h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[180px_1fr]">
              <dt className="text-muted-foreground">Declared source</dt>
              <dd>{record.source}</dd>
              <dt className="text-muted-foreground">Measurement</dt>
              <dd>{record.units} · bulk RNA</dd>
              <dt className="text-muted-foreground">Upstream authentication</dt>
              <dd>Pending independent verification</dd>
              <dt className="text-muted-foreground">
                Retrieval date / raw digest
              </dt>
              <dd>Not recorded in the bundled snapshot</dd>
              <dt className="text-muted-foreground">
                Protein / isoform accession
              </dt>
              <dd>
                Not verified for this record; legacy accessions are not imported
              </dd>
            </dl>
            <div className="mt-5 flex flex-wrap gap-4 text-sm text-primary">
              <a
                href={`https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(`${record.gene}[sym] AND Homo sapiens[orgn]`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline"
              >
                Search NCBI Gene <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={`https://www.proteinatlas.org/search/${encodeURIComponent(record.gene)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline"
              >
                Search Human Protein Atlas <ArrowUpRight className="h-3 w-3" />
              </a>
              <Link to="/docs" className="underline">
                Methods and release limits
              </Link>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              External searches are navigation aids, not evidence imported or
              verified by CellSurf.
            </p>
          </section>
          <section id="missing-evidence" className="panel mt-6">
            <h2 className="text-xl font-semibold">
              What this record does not establish
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {[
                "Surface localization & accessibility",
                "Cell-type & disease discrimination",
                "Antibody / panel validation",
              ].map((title) => (
                <div key={title} className="rounded border bg-slate-50 p-4">
                  <h3 className="font-semibold">{title}</h3>
                  <span className="uncertain-label mt-3">
                    Not measured in this release
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Not measured is not a negative finding. Independent assays,
              context-specific claims, and reagent-level validation are required
              before treating a candidate as a validated surface marker.
            </p>
          </section>
        </>
      )}
    </Layout>
  );
}
