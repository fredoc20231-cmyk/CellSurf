# Scientific integrity release candidate

The evidence workspace uses the bundled GTEx v8 normal RNA snapshot (41 genes, 54 categories). It does not assert upstream authenticity, tumor abundance, protein exposure, toxicity or drug efficacy. Missing measurements remain null. The legacy catalogue is unverified and not a therapeutic ranking. Legacy simulated analysis routes are quarantined in this candidate. Historical code remains for audit.

Run: pnpm install --frozen-lockfile; pnpm test; pnpm typecheck; pnpm build; pnpm dev. Open / or /evidence. API: GET /api/evidence and GET /api/evidence/FOLR1. Export the matrix from the workspace.

Release gates: passing CI and browser smoke test; verify upstream accessions and data provenance; deposit versioned source/data with a license approved by the owner. Independent tumor, proteomic, single-cell and therapeutic benchmarks are not yet implemented. Cite the historical manuscript against its original snapshot, not this changed branch.

## Local cohort analysis

Upload JSON in the evidence workspace. Example schema (synthetic test only):

```json
{
  "study": "example fixture",
  "release": "test",
  "processing": "same TPM pipeline",
  "rows": [
    { "patient": "T01", "group": "tumor", "gene": "FOLR1", "tpm": 12 },
    { "patient": "N01", "group": "normal", "gene": "FOLR1", "tpm": 2 }
  ]
}
```

Use de-identified independent patients, one observation per gene and patient. Paired designs are rejected. Prevalence uses observed tumor patients, Wilson intervals assume independent patients, and the normal Q95 is linearly interpolated. The descriptive log2 contrast uses a pseudocount of 1 TPM in the UI. Small cohorts are not reliable estimates of population tails. No differential-expression significance, protein accessibility or therapeutic safety is inferred. Metadata is supplied by users, not independently authenticated. No upload to server occurs.

## Pareto and pair analysis

The workspace offers a non-dominated front maximizing lower Wilson prevalence bound and descriptive log2 contrast while minimizing normal Q95. Default eligibility requires 20 observed patients per group; this is not a power calculation. Pair analysis counts joint threshold detection only among patients with both measurements; incomplete pairs are reported. Bulk co-detection is not single-cell co-expression. Aggregate JSON export includes settings and results. These functions do not establish therapeutic actionability.

## Identifier audit

Run `pnpm exec tsx scripts/audit-accessions.ts` with internet access. The output accession-audit.json records source URLs, release headers, identity checks, response hashes and localization annotations. Nonmatching or unavailable records cause a nonzero exit; no automatic corrections are made. A mixed or missing release also fails. This is a live audit, not a pinned reference dataset; preserve the output and raw upstream data separately for a reproducible release. Identity match does not validate surface localization or therapeutic suitability.

## Bundled-content integrity and reproducible reports

The `/release` resource and `GET /api/reference-release` identify exact canonical bundled content with SHA-256 and report actual coverage/missingness. Structural validation runs before serving profiles; invalid identifiers, duplicate or unexpected categories, and invalid numeric TPM values fail closed. Client response checks also recompute summary consistency. These are technical integrity checks, not independent upstream authentication.

Reference JSON reports preserve complete records, release identity, allowlisted export context, methods and limitations, with a separate canonical payload checksum. The export verifies consistent release headers and unchanged record measurements. Report verification is browser-local and bounded to 5 MB; no selected file is uploaded. An unkeyed checksum can detect inconsistency but cannot prove authorship, source authenticity, or scientific validity.

`pnpm validate:reference` passes structural integrity for the current bundle while explicitly reporting `upstreamAuthenticated: false` and `scientificReleaseReady: false`. `pnpm validate:reference --scientific` deliberately fails until the manifest's scientific blockers are resolved. Do not weaken that gate to label the application a validated surface-marker resource.

## Sidebar metrics and dedicated research sections

Home, Database, Analysis, Visualizations, Surface Explorer, Documentation and Help are the primary left-panel research resources. Analysis exposes the existing unpaired independent-patient local workspace directly. Visualizations maps actual category-level RNA to explicit scales and tables. Surface Explorer provides RNA candidate filtering and structured evidence gaps, not independently validated surface or druggability classifications. Historical simulated APIs remain quarantined.

Total Targets counts available reference gene records, not validated surface targets. Druggability is not evaluated in the supported data. Requested figures of 10,245 total targets and 3,182 druggable are displayed only as unverified requested figures, never as loaded reference counts. Validating those totals requires an authenticated dataset, a precise target-entity/duplicate definition, and evidence-backed druggability criteria.
