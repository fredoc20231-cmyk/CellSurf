import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { EvidenceAvailability } from "@/components/EvidenceAvailability";
import { ReferenceNotice, ReferenceState } from "@/components/ReferenceState";
import { ResearchReportButton } from "@/components/ResearchReportButton";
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
  const location = useLocation();
  const [activeSection, setActiveSection] = useState(location.hash);
  useEffect(() => {
    setActiveSection(location.hash);
    const syncHash = () => setActiveSection(window.location.hash);
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [location.hash]);
  const top =
    record?.tissues
      .filter((item) => item.tpm !== null)
      .sort((a, b) => b.tpm! - a.tpm!)
      .slice(0, 12) ?? [];
  return (
    <Layout>
      <Link
        to="/database"
        className="mb-4 inline-flex items-center gap-2 text-sm text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Marker records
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
              <p className="eyebrow mb-2">Reference record · Homo sapiens</p>
              <h1 className="font-mono text-3xl font-semibold md:text-4xl">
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
                <Download className="mr-2 h-4 w-4" aria-hidden="true" /> Export
                record
              </Button>
              <ResearchReportButton records={[record]} scope="single_record" />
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
            className="record-section-nav my-5 flex flex-wrap items-center gap-x-1 border-b"
          >
            <span className="mr-3 py-2 text-xs text-muted-foreground">
              In this record
            </span>
            <a
              href="#overview"
              aria-current={
                activeSection === "#overview" ? "location" : undefined
              }
            >
              Overview
            </a>
            <a
              href="#missing-evidence"
              aria-current={
                activeSection === "#missing-evidence" ? "location" : undefined
              }
            >
              Evidence availability
            </a>
            <a
              href="#expression"
              aria-current={
                activeSection === "#expression" ? "location" : undefined
              }
            >
              RNA expression
            </a>
            <a
              href="#record-provenance"
              aria-current={
                activeSection === "#record-provenance" ? "location" : undefined
              }
            >
              Provenance
            </a>
          </nav>
          <section
            id="overview"
            className="panel"
            aria-labelledby="overview-title"
          >
            <h2 id="overview-title" className="mb-4 text-xl font-semibold">
              Evidence overview
            </h2>
            <dl className="mb-5 grid gap-x-6 gap-y-3 border-b pb-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Record key</dt>
                <dd className="mt-1 font-mono">{record.gene}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Species</dt>
                <dd className="mt-1">Homo sapiens</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Measured entity / assay
                </dt>
                <dd className="mt-1">Gene-level RNA · bulk RNA</dd>
              </div>
            </dl>
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">
                  Measured categories
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {record.all.n}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    of {record.tissues.length}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Maximum median TPM
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatNumber(record.all.max)}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">
                  {record.maximumCategory &&
                    formatTissue(record.maximumCategory)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Yanai tissue specificity τ
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatNumber(record.all.tau, 4)}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">
                  All reference categories
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  τ excluding cultured cells
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {formatNumber(record.normal.tau, 4)}
                </dd>
                <dd className="mt-1 text-xs text-muted-foreground">
                  {record.normal.n} measured categories
                </dd>
              </div>
            </dl>
            <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
              These are descriptive summaries of category-level median RNA
              expression. They do not establish cell-surface localization,
              extracellular accessibility, or population-level safety. A gene
              symbol is not a verified protein or isoform accession.
            </p>
          </section>
          <section
            id="missing-evidence"
            className="panel mt-5"
            aria-labelledby="availability-title"
          >
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="availability-title" className="text-xl font-semibold">
                Evidence availability & gaps
              </h2>
              <Link
                to="/release"
                className="text-sm text-primary underline underline-offset-4"
              >
                Release quality and limits
              </Link>
            </div>
            <EvidenceAvailability measurements={record.tissues} />
            <p className="mt-3 text-sm text-muted-foreground">
              Cell-type and disease discrimination are also not established by
              this normal-tissue bulk RNA snapshot. Independent assays,
              context-specific claims, and reagent-level validation are required
              before treating a candidate as a validated surface marker.
            </p>
          </section>
          <section
            id="expression"
            className="mt-5"
            aria-labelledby="expression-title"
          >
            <div className="mb-3">
              <h2 id="expression-title" className="text-xl font-semibold">
                RNA expression
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Category-level medians, not individual-cell measurements.
                Cultured-cell categories are included; missing values are not
                zero.
              </p>
            </div>
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div className="panel">
                <h3 className="font-semibold">Highest measured categories</h3>
                <p className="mb-5 mt-1 text-xs text-muted-foreground">
                  Median TPM. Bars are linearly scaled to this record's maximum;
                  cultured categories are included.
                </p>
                {top.length > 0 ? (
                  <div
                    className="space-y-3"
                    role="img"
                    aria-label={`Top ${top.length} measured RNA categories for ${record.gene}; exact measurements are in the complete table.`}
                  >
                    {top.map((item) => (
                      <div key={item.tissue}>
                        <div className="mb-1 flex justify-between gap-3 text-xs">
                          <span>{formatTissue(item.tissue)}</span>
                          <span className="font-mono">
                            {formatNumber(item.tpm)}
                          </span>
                        </div>
                        <div className="h-2 rounded-sm bg-slate-100">
                          <div
                            className="h-2 rounded-sm bg-primary"
                            style={{
                              width: `${record.all.max && item.tpm !== null ? (item.tpm / record.all.max) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No measured RNA categories are available for this record.
                  </p>
                )}
              </div>
              <div>
                <div
                  className="table-scroll max-h-[40rem] rounded-md border"
                  role="region"
                  aria-label="Complete RNA category measurements"
                  tabIndex={0}
                >
                  <table className="scientific-table min-w-[460px]">
                    <caption className="px-4 pt-4">
                      Complete category measurements · median TPM ·{" "}
                      {record.tissues.length} categories
                    </caption>
                    <thead className="sticky top-0 z-10">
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
                            className="!bg-transparent !font-normal !text-foreground"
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
                <p className="mt-2 text-xs text-muted-foreground">
                  Scroll the complete table to inspect every category. Record
                  export includes all categories.
                </p>
              </div>
            </div>
          </section>
          <section
            id="record-provenance"
            className="panel mt-5"
            aria-labelledby="provenance-title"
          >
            <h2 id="provenance-title" className="text-xl font-semibold">
              Provenance & external lookup
            </h2>
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[180px_1fr]">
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
                Bundled-content integrity
              </dt>
              <dd>
                <Link
                  to="/release"
                  className="text-primary underline underline-offset-4"
                >
                  Inspect release fingerprint and structural checks
                </Link>
              </dd>
              <dt className="text-muted-foreground">
                Protein / isoform accession
              </dt>
              <dd>
                Not verified for this record; legacy accessions are not imported
              </dd>
            </dl>
            <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
              A bundled-content checksum identifies the snapshot; it does not
              authenticate the upstream source or establish biological validity.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 text-sm text-primary">
              <a
                href={`https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(`${record.gene}[sym] AND Homo sapiens[orgn]`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4"
              >
                Search NCBI Gene{" "}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={`https://www.proteinatlas.org/search/${encodeURIComponent(record.gene)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-4"
              >
                Search Human Protein Atlas{" "}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
              <Link to="/docs" className="underline underline-offset-4">
                Methods and release limits
              </Link>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              External searches are navigation aids, not evidence imported or
              verified by CellSurf. External lookup links open a new tab.
            </p>
          </section>
        </>
      )}
    </Layout>
  );
}
