import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Fingerprint,
  AlertTriangle,
  FileCheck2,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { ReferenceState } from "@/components/ReferenceState";
import { ResearchReportButton } from "@/components/ResearchReportButton";
import { useReferenceRelease } from "@/lib/release";
import { useReferenceCatalog } from "@/lib/reference";
import { LatestResearchReportReader } from "@/lib/reportReader";

type Verification = NonNullable<
  Awaited<ReturnType<LatestResearchReportReader["read"]>>
>;
export default function ReferenceRelease() {
  const query = useReferenceRelease();
  const catalog = useReferenceCatalog();
  const release = query.data;
  const reader = useRef(new LatestResearchReportReader());
  const [verification, setVerification] = useState<Verification | null>(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  useEffect(() => () => reader.current.invalidate(), []);

  async function checkFile(file: File) {
    setVerification(null);
    setFileError(null);
    setReading(true);
    const token = reader.current.token + 1;
    try {
      const result = await reader.current.read(file);
      if (result) setVerification(result);
    } catch (error) {
      if (reader.current.isCurrent(token))
        setFileError(
          error instanceof Error
            ? error.message
            : "The report could not be checked.",
        );
    } finally {
      if (reader.current.isCurrent(token)) setReading(false);
    }
  }
  return (
    <Layout>
      <p className="eyebrow mb-2">Reference resources / Data & quality</p>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Reference release & quality
          </h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">
            Inspect the exact bundled content, its structural checks, and the
            scientific questions this release cannot answer.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void query.refetch();
            void catalog.refetch();
          }}
        >
          Refresh release checks
        </Button>
      </div>
      <div className="mb-6 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <strong>Integrity is not authenticity.</strong> A checksum identifies
        content. It does not verify the upstream source, protein localization,
        antibody performance, or clinical suitability.
      </div>
      <ReferenceState
        loading={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {release && !query.error && (
        <>
          <section className="panel" aria-labelledby="release-identity">
            <h2
              id="release-identity"
              className="flex items-center gap-2 text-xl font-semibold"
            >
              <Fingerprint
                className="h-5 w-5 text-primary"
                aria-hidden="true"
              />{" "}
              Release identity
            </h2>
            <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm md:grid-cols-[190px_1fr]">
              <dt className="text-muted-foreground">
                Content-addressed release
              </dt>
              <dd className="font-mono">{release.releaseId}</dd>
              <dt className="text-muted-foreground">Declared source</dt>
              <dd>{release.source.declaredName}</dd>
              <dt className="text-muted-foreground">Measurement context</dt>
              <dd>Homo sapiens · category-level median bulk RNA · TPM</dd>
              <dt className="text-muted-foreground">SHA-256 fingerprint</dt>
              <dd className="break-all font-mono text-xs">
                {release.integrity.digest}
              </dd>
              <dt className="text-muted-foreground">Fingerprint scope</dt>
              <dd>
                Canonical bundled JSON snapshot: sorted object keys, preserved
                array order. Not a raw upstream-file digest.
              </dd>
              <dt className="text-muted-foreground">Upstream authentication</dt>
              <dd>Pending independent verification</dd>
              <dt className="text-muted-foreground">
                Retrieval date / license
              </dt>
              <dd>
                Retrieval date not recorded · source license not independently
                verified
              </dd>
            </dl>
            <div className="mt-5 flex flex-wrap gap-3 border-t pt-4 text-xs">
              <span className="evidence-label">
                {release.coverage.geneCount} bundled genes
              </span>
              <span className="evidence-label">
                {release.coverage.categoryCount} reference categories
              </span>
              <span className="evidence-label">
                {release.coverage.culturedCategoryCount} cultured-cell
                categories
              </span>
              <span className="evidence-label">
                {release.coverage.observedValueCount} observed values
              </span>
              <span className="uncertain-label">
                {release.coverage.missingValueCount} missing values
              </span>
            </div>
          </section>
          <section
            className="mt-6 overflow-x-auto rounded-md border bg-white"
            aria-labelledby="quality-checks"
          >
            <h2 id="quality-checks" className="px-5 py-4 text-xl font-semibold">
              Content checks & provenance gaps
            </h2>
            <table className="scientific-table">
              <caption className="sr-only">
                Structural validation outcomes are separate from unresolved
                scientific provenance.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">Status</th>
                  <th scope="col">Interpretation</th>
                </tr>
              </thead>
              <tbody>
                {release.checks.map((check) => (
                  <tr key={check.id}>
                    <th scope="row" className="!font-semibold">
                      {check.label}
                    </th>
                    <td>
                      <span
                        className={
                          check.status === "passed"
                            ? "evidence-label"
                            : "uncertain-label"
                        }
                      >
                        {check.status === "passed" ? (
                          <CheckCircle2
                            className="mr-1 h-3 w-3"
                            aria-hidden="true"
                          />
                        ) : (
                          <AlertTriangle
                            className="mr-1 h-3 w-3"
                            aria-hidden="true"
                          />
                        )}
                        {check.status === "passed"
                          ? "Passed integrity check"
                          : "Unresolved / caution"}
                      </span>
                    </td>
                    <td>{check.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="panel mt-6" aria-labelledby="release-blockers">
            <h2 id="release-blockers" className="text-xl font-semibold">
              Not ready for a validated scientific release
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Passing structural checks does not resolve these
              scientific-release blockers.
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
              {release.scientificRelease.blockers.map((blocker) => (
                <li key={blocker}>{blocker}</li>
              ))}
            </ul>
            <Link
              to="/docs"
              className="mt-4 inline-block text-sm font-semibold text-primary underline"
            >
              Read methods and evidence boundaries
            </Link>
          </section>
          <section
            className="panel mt-6"
            aria-labelledby="reproducible-reports"
          >
            <h2 id="reproducible-reports" className="text-xl font-semibold">
              Reproducible reference reports
            </h2>
            <p className="mb-4 mt-2 text-sm text-muted-foreground">
              Download all complete reference records with a release
              fingerprint, export context, methods, limitations, and a
              verifiable payload checksum. Reports contain no local patient
              data.
            </p>
            <ReferenceState
              loading={catalog.isPending}
              error={catalog.error}
              retry={() => void catalog.refetch()}
            />
            {!catalog.isPending && !catalog.error && (
              <ResearchReportButton
                records={catalog.data ?? []}
                scope="complete_release"
                label="Download complete release report (JSON)"
              />
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              Filtered and single-record reports are also available from search
              results and gene records. Exports preserve all underlying category
              measurements, not just displayed rows.
            </p>
          </section>
        </>
      )}
      <section className="panel mt-6" aria-labelledby="local-verification">
        <h2
          id="local-verification"
          className="flex items-center gap-2 text-xl font-semibold"
        >
          <FileCheck2 className="h-5 w-5 text-primary" aria-hidden="true" />{" "}
          Check a report locally
        </h2>
        <p className="mb-4 mt-2 text-sm text-muted-foreground">
          Select a CellSurf reference report (maximum 5 MB). Schema and SHA-256
          checks run in this browser; the file is not uploaded or retained by
          CellSurf.
        </p>
        <label
          htmlFor="report-file"
          className="mb-2 block text-sm font-semibold"
        >
          CellSurf research-report JSON
        </label>
        <input
          id="report-file"
          type="file"
          accept=".json,application/json"
          className="max-w-full text-sm"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void checkFile(file);
          }}
        />
        {reading && (
          <p role="status" className="mt-4 text-sm">
            Checking the report schema and canonical payload checksum…
          </p>
        )}
        {fileError && (
          <p role="alert" className="mt-4 text-sm text-red-800">
            {fileError}
          </p>
        )}
        {verification && (
          <div
            role="status"
            className={`mt-4 rounded border p-4 text-sm ${verification.matches ? "border-teal-200 bg-teal-50" : "border-red-200 bg-red-50"}`}
          >
            <p className="font-semibold">
              {verification.matches
                ? "Payload checksum matches"
                : "Payload checksum mismatch — report content changed"}
            </p>
            <p className="mt-2">
              {verification.recordCount} reference records · scope:{" "}
              {verification.scope.replace(/_/g, " ")} · exported{" "}
              {verification.createdAt}
            </p>
            <p className="mt-1 break-all font-mono text-xs">
              {verification.releaseId}
            </p>
            {release && (
              <p className="mt-2">
                {verification.referenceDigest === release.integrity.digest
                  ? "Reference fingerprint matches the currently loaded release."
                  : "Reference fingerprint differs from the currently loaded release; do not treat the datasets as interchangeable."}
              </p>
            )}
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          A matching unkeyed checksum detects content inconsistency; it does not
          establish authorship or scientific validity. Someone who changes a
          report can calculate a new checksum.
        </p>
      </section>
    </Layout>
  );
}
