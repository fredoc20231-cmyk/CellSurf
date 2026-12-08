# CellSurf

CellSurf is a research interface for gene-level evidence relevant to cell-surface marker discovery. This release exposes a bundled GTEx v8 normal-tissue bulk RNA reference, local de-identified cohort analysis, and descriptive comparisons. It is **not** a validated surface-protein atlas, clinical decision system, or therapeutic target ranking.

## Run and verify

Use Node.js 22 and the repository-pinned pnpm toolchain. Run `corepack enable`, then `pnpm install --frozen-lockfile`.

```sh
pnpm dev        # React/Vite + Express on port 3000
pnpm typecheck # TypeScript checks
pnpm test      # Unit, API, Node production, and Netlify regression tests
pnpm build     # dist/spa and dist/server/node-build.mjs
pnpm start     # Production listener; respects PORT
pnpm audit     # Audit installed production and development dependencies
pnpm validate:reference # Bundled structural checks, canonical SHA-256 and coverage
pnpm check     # Typecheck, tests, reference integrity and production build
```

`pnpm-workspace.yaml` records reviewed lifecycle-script permissions and compatible dependency-security overrides. Do not use interactive build approval or bypass the lockfile in CI. The production Dockerfile installs the pinned dependencies, builds the frontend/server, and runs as a non-root user. Health is `GET /api/health`; it reports service availability, not scientific data validity.

## Implemented interface

The original NCBI-inspired scientific shell uses a persistent desktop left panel with primary labels in order: **Home, Database, Analysis, Visualizations, Surface Explorer, Documentation, Help**. Compare and Data & quality remain secondary resources; mobile navigation is collapsible and labeled. The Home route `/` is a search/coverage dashboard rather than another copy of Database.

Sidebar **Total Targets** describes the available bundled gene-record count, not validated surface targets. **Druggable** is not evaluated because no supported druggability dataset is present. Requested figures **10,245** total targets and **3,182** druggable are shown only as explicitly unverified requested figures, not loaded catalog totals. No scientific values were invented to satisfy them.

`/database` provides case-insensitive gene-symbol search, OR-separated gene lists, measured-category TPM filters, descriptive tissue-specificity thresholds, cultured-category exclusion, sort controls, pagination, persistent URL state, and selection across pages. The current 41-gene catalog is fetched as a complete small reference array; filtering and pagination are client-side, not a scalable database-search backend.

`/targets/:geneId` shows an actual record, source and measurement context, expression summaries, measured-category bars, a complete table, and explicit evidence gaps. Symbols are not presented as verified protein identifiers. External resource searches are labeled as lookups, not imported evidence.

`/compare` compares up to six genes in the same RNA reference context. Oversized requests are not silently truncated. CSV exports explicitly cover all filtered or selected complete records, with source and limitation fields; missing values remain blank, not zero.

`/analysis` directly provides reference calculations, a local JSON cohort workspace, Wilson prevalence intervals, descriptive log2 contrast, Pareto eligibility, and patient-level complete-case AND/OR detection; it is not a redirect. `/evidence` preserves the existing resource. Files stay in browser memory. Aggregate exports include analysis settings but no raw patient rows or patient identifiers. The synthetic template is only a schema example. Do not upload identifiable medical records.

`/visualizations` is an interactive measured-expression workspace with URL-restorable gene selections, linear/log1p scales, profile/heatmap views, cultured-category exclusion, source context, legends, exact tables, and complete-record exports. Missing values are distinct from observed zero. There is no simulated UMAP or protein expression.

`/surface-explorer` is a functional RNA-candidate filtering and evidence-gap workspace, with gene/category/TPM/τ controls, record navigation, selected comparison, and complete all-filtered/selected exports. It does not infer membrane localization, extracellular accessibility, reagents, druggability, or clinical suitability from RNA; historical simulated Surface Explorer code/APIs remain quarantined.

`/release` exposes the exact canonical bundled-content fingerprint, actual coverage/missingness, structural checks, unresolved provenance, and scientific-release blockers. `GET /api/reference-release` provides the same versioned manifest. The API validates the bundle before serving it; client response checks reject inconsistent summaries and duplicate categories. Evidence responses retain their JSON contracts and identify their release using `X-CellSurf-Reference-Release`.

JSON research reports include complete reference records, release identity, allowlisted search/selection context, methods, limitations, and a canonical payload SHA-256. Reports refetch release-consistent records and reject stale mixed-release data. Local report verification accepts JSON up to 5 MB and runs without uploading the file. Checksums are unkeyed content-consistency checks, not signatures, source authentication, or scientific validity. Patient cohorts are not included in reference reports.

`/docs` and `/help` provide Documentation and Help for the actual methods, API, navigation, requested-versus-measured metrics, privacy, and missing capabilities. All requested primary sections have real routes. Historical simulated API families remain HTTP 503 and are not imported into the active server.

## Application structure

`client/pages/Reference*.tsx` owns the supported catalog, record, comparison, methods, and help pages. `client/components/Layout.tsx` provides original teal scientific branding, search, navigation, and honest reference status. `client/components/evidence/` separates reference and local-analysis panels. `client/lib/reference.ts` validates API shapes and performs safe reference CSV export; `client/lib/catalog.ts` contains tested search and numeric URL helpers.

`shared/evidence.ts` reads the unchanged bundled RNA snapshot after `shared/reference-integrity.ts` validates it. `shared/reference-release.ts` defines the client-safe manifest contract; `server/reference-release.ts` computes the Node-side fingerprint. `client/lib/release.ts`, `researchReport.ts`, and `reportReader.ts` implement release-consistent API reads, reproducible exports, and race-safe local verification. `shared/cohort.ts` and `shared/prioritization.ts` enforce independent, unpaired patient data conventions and preserve incomplete observations and scientific limits.

`server/index.ts` registers supported evidence, health, and configured contact APIs. `server/production.ts` provides tested Express 5 SPA/API/static handling. `server/node-build.ts` validates the production port and drains connections on shutdown. `netlify/functions/api.ts` applies the same server contracts to Netlify functions, with rewritten-path and malformed-body tests. `public/manus-routes.json` declares all page routes for managed Preview.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the runbook: required environment (notably `TRUST_PROXY` behind a proxy), measured resource sizing, the CSP report-only rollout, health semantics and known limitations. `pnpm build` also precompresses static assets (brotli + gzip) so the server spends no request-time CPU on bundles.

## Configuration and security

No environment file is required for public bundled-reference browsing or local cohort processing. Keep credentials out of Git and client code; `.env` and `.env.*` are ignored except `.env.example`. The existing `VITE_PUBLIC_BUILDER_KEY` is a client-public Builder configuration field, not a reason to put server credentials in it.

Optional contact delivery requires `RESEND_API_KEY`, `RESEND_FROM` and `CONTACT_SUPPORT_EMAIL`; there is deliberately no built-in default recipient. With any of them missing or invalid, the endpoint returns a truthful unavailable response rather than pretending to store or deliver the message. Responses are validated, provider requests are time-bounded, and no contact PII is retained or logged. Per-instance abuse protection is not a substitute for a distributed production gateway limiter.

The production server sends a Content-Security-Policy (scripts and network connections limited to the app's own origin, so local cohort data cannot be exfiltrated by injected content), frame blocking, `Referrer-Policy: no-referrer`, HSTS and related headers; `netlify.toml` declares the same set for Netlify static hosting and a test fails if they drift. Set `CELLSURF_CSP_MODE=report-only` to trial the policy before enforcing it. Behind a reverse proxy set `TRUST_PROXY` to the trusted hop count (e.g. `1`) so the per-client contact limit sees real client addresses; `TRUE` is rejected as unsafe. Cross-origin browsers may only read public GET data; POST endpoints are same-origin. The CellChat runner route is never mounted by the Netlify adapter, regardless of environment variables.

## Scientific release gates

The snapshot declares GTEx Portal API v2, gtex_v8, GENCODE v26, and median TPM but lacks independently authenticated upstream files, retrieval dates, and response digests. The 41 gene profiles and 54 reference categories are not the complete surfaceome. No curated scientific data values were changed in this upgrade.

`pnpm validate:reference` checks bundled content integrity, not scientific readiness. `pnpm validate:reference --scientific` deliberately exits nonzero while provenance, licensing, surface-evidence, and clinical-benchmark gates remain unresolved. This distinction prevents passing code checks from being presented as biological validation.

Cell-type ontologies, protein isoform mapping, extracellular accessibility evidence, claim-level publication provenance, antibody validation, instrument-aware panel optimization, and durable user workspaces are future capabilities. They must not be inferred from RNA measurements or simulated during an upstream outage. See [scientific release limits](SCIENTIFIC_RELEASE.md) and [advanced domain requirements](docs/SCIENTIFIC_PLATFORM_REQUIREMENTS.md).

## Builder.io / bilder.io interface handoff

Use [the repository-specific interface brief](docs/BUILDER_INTERFACE_BRIEF.md) to improve the actual connected application. Preserve the original CellSurf identity and the distinction between implemented RNA evidence and future surface-marker validation. Do not copy NCBI branding, government banners, or unsupported claims.

This change saves source code and a managed Preview checkpoint; publication is a separate action. A build, passing tests, or an API health response does not certify scientific validity or confirm a production deployment.

## CellChat integration

The `/communication` workspace provides a searchable function catalogue, native upstream CellChat R execution (optional, token-gated private Node deployment), browser-local result import, ligand/receptor/pathway filters, sender–receiver counts, and complete JSON/filtered CSV export. See [runner setup and limits](integrations/cellchat/README.md). The stock deployment does not include R; no simulated fallback. RNA inference is not observed binding or accessibility. Full runtime qualification requires installed R/CellChat and real de-identified data.
