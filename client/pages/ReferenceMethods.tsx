import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { ReferenceNotice } from "@/components/ReferenceState";

export default function ReferenceMethods() {
  return (
    <Layout>
      <p className="eyebrow mb-2">Methods, provenance & API</p>
      <h1 className="text-3xl font-bold tracking-tight">
        Know what the evidence supports
      </h1>
      <p className="mb-5 mt-2 text-muted-foreground">
        Implemented measurements, reproducible calculations, and explicit limits
        of this CellSurf release.
      </p>
      <ReferenceNotice />
      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Methods sections" className="panel h-fit text-sm">
          <div className="space-y-3">
            {[
              ["snapshot", "Reference snapshot"],
              ["calculations", "Reference calculations"],
              ["cohort", "Local cohort methods"],
              ["integrity", "Integrity & reports"],
              ["api", "Public API"],
              ["future", "Not implemented"],
            ].map(([id, text]) => (
              <a
                className="block text-primary underline-offset-4 hover:underline"
                key={id}
                href={`#${id}`}
              >
                {text}
              </a>
            ))}
          </div>
        </nav>
        <div className="space-y-6">
          <section id="snapshot" className="panel">
            <h2 className="text-xl font-semibold">
              Reference snapshot and provenance
            </h2>
            <p className="mt-3">
              The repository bundles 41 gene-symbol-keyed profiles across 54
              GTEx v8 categories, including two cultured-cell categories. The
              snapshot declares GTEx Portal API v2, dataset gtex_v8, GENCODE
              v26, and median transcripts per million (TPM).
            </p>
            <p className="mt-3">
              The bundled data has not been independently authenticated against
              pinned upstream files. Retrieval dates, source response digests,
              donor-level records, and source licenses are not recorded in the
              snapshot. A reproducible research release requires those gaps to
              be resolved; this interface does not retroactively certify its
              provenance.
            </p>
            <p className="mt-3">
              Genes are keyed by symbols, not verified protein accessions or
              isoforms. Historical catalog annotations remain quarantined.
              External NCBI and Human Protein Atlas links are searches, not
              verified cross-references.
            </p>
            <a
              className="mt-3 inline-block text-primary underline"
              href="https://gtexportal.org/"
              target="_blank"
              rel="noopener noreferrer"
            >
              GTEx Portal
            </a>
          </section>
          <section id="calculations" className="panel">
            <h2 className="text-xl font-semibold">
              Descriptive reference calculations
            </h2>
            <p className="mt-3">
              For measured nonnegative expression values x and n categories,
              tissue specificity is Yanai τ = Σ(1 − xᵢ / max(x)) / (n − 1). It
              is unavailable when fewer than two categories are measured or all
              measured values are zero. Missing measurements are not replaced
              with zero.
            </p>
            <p className="mt-3">
              The normal-category view excludes labels beginning with{" "}
              <code>Cells_</code>. These categories are not independent patient
              measurements, and τ is not a cell-type discrimination score.
              Descriptive threshold sensitivity is not a clinical threshold or
              evidence of protein exposure.
            </p>
          </section>
          <section id="cohort" className="panel">
            <h2 className="text-xl font-semibold">
              Local patient-level cohort analysis
            </h2>
            <p className="mt-3">
              The evidence workspace accepts de-identified JSON with study,
              release, processing, and rows containing patient, group, gene, and
              tpm. Groups must be tumor or normal. Duplicate gene/patient
              observations and paired or inconsistent patient-group assignments
              are rejected. TPM must be finite and nonnegative; datasets must
              use comparable processing.
            </p>
            <p className="mt-3">
              Files are processed in browser memory and are not uploaded by
              CellSurf. Results count observed independent patients per gene.
              Prevalence uses the selected TPM cutoff and reports a 95% Wilson
              interval. Normal Q95 uses linear interpolation. Descriptive log2
              contrast uses a pseudocount of 1 TPM. Small cohorts do not
              reliably estimate population tails; no differential-expression
              p-values are inferred.
            </p>
            <p className="mt-3">
              Pareto comparison maximizes the lower prevalence bound and log2
              contrast while minimizing normal Q95. The minimum observed
              patients per group is an eligibility rule, not a power
              calculation. Two-gene AND/OR detection uses only patients with
              both measurements, reports incomplete observations, and remains
              bulk RNA—not single-cell co-expression.
            </p>
            <p className="mt-3">
              User-supplied metadata is not independently authenticated. Private
              uploads are not saved to an account. Aggregate exports do not
              contain raw patient-level rows. Computational candidates do not
              establish therapeutic actionability.
            </p>
            <Link
              className="mt-3 inline-block text-primary underline"
              to="/evidence"
            >
              Open local analysis workspace
            </Link>
          </section>
          <section id="integrity" className="panel">
            <h2 className="text-xl font-semibold">
              Reference integrity and reproducible reports
            </h2>
            <p className="mt-3">
              The bundled reference is validated before serving: identifiers and
              category labels must be unique, measurements finite and
              nonnegative, and unknown category keys are rejected. Missing
              values remain missing. API response summaries are checked against
              their complete measured values before display or export.
            </p>
            <p className="mt-3">
              The release SHA-256 fingerprints canonical bundled JSON, with
              sorted object keys and preserved array order. It is not a raw
              upstream-response digest, signature, or proof of source
              authenticity. The release-quality page lists actual coverage,
              integrity checks, and unresolved scientific-release blockers.
            </p>
            <p className="mt-3">
              JSON research reports include complete reference records, release
              identity, allowlisted view context, methods, and limitations.
              Export refetches the catalog and checks its release header and
              record consistency; a changed reference must be reloaded before
              export. A separate SHA-256 covers the canonical report payload.
              Verification runs locally in the browser and does not upload the
              file. A matching unkeyed checksum does not establish authorship or
              scientific validity.
            </p>
            <Link
              className="mt-3 inline-block text-primary underline"
              to="/release"
            >
              Inspect release checks and verify a report
            </Link>
          </section>
          <section id="api" className="panel">
            <h2 className="text-xl font-semibold">Implemented public API</h2>
            <div className="mt-4 space-y-4 text-sm">
              <p>
                <code>GET /api/reference-release</code> returns the versioned
                release manifest, canonical SHA-256, actual coverage, content
                checks, and scientific-release blockers. Evidence responses
                expose <code>X-CellSurf-Reference-Release</code> to detect
                mixed-release exports; existing JSON profile and catalog shapes
                are unchanged.
              </p>
              <p>
                <code>GET /api/evidence</code> returns the complete bundled
                reference array. The current catalog is small and
                filtered/paginated in the client; this is not a server-side
                database search service.
              </p>
              <p>
                <code>GET /api/evidence/:gene</code> returns one profile with
                tissues, units, source, status, all-category and non-cultured
                summaries, and limitations. Symbols are normalized. An absent
                gene returns HTTP 404 with a missing profile.
              </p>
              <p>
                <code>GET /api/health</code> reports service health only—not
                data freshness, biological validity, or a live upstream
                connection.
              </p>
              <p>
                Historical target, refresh, learning, and surface-explorer API
                families return HTTP 503. Unknown API paths return JSON HTTP
                404. There is no authenticated saved-work service in this
                release.
              </p>
            </div>
            <pre className="mt-5 rounded border bg-slate-50 p-4 text-xs">
              <code>
                {"curl https://YOUR_CELLSURF_ORIGIN/api/evidence/FOLR1"}
              </code>
            </pre>
            <p className="mt-3 text-xs text-muted-foreground">
              Replace the example origin with your deployment. No API
              credentials are required for public bundled reference reads.
            </p>
          </section>
          <section id="future" className="panel">
            <h2 className="text-xl font-semibold">
              Advanced platform capabilities not yet implemented
            </h2>
            <p className="mt-3">
              Cell-type ontologies, independently verified protein and isoform
              identifiers, direct extracellular surface evidence, claim-level
              literature provenance, antibody validation, instrument-aware panel
              optimization, and account-backed saved projects need additional
              data and backend work. The interface does not fabricate these
              features or label an RNA candidate as a validated surface marker.
            </p>
            <p className="mt-3">
              Before releasing them, model expression, plasma-membrane
              localization, topology, and live-cell reagent accessibility
              separately. Scope evidence by species, tissue, cell type, disease
              state, and assay. Track observations, source versions,
              contradictions, and not-tested versus not-detected outcomes.
              Candidate panels require experimental validation.
            </p>
          </section>
        </div>
      </div>
    </Layout>
  );
}
