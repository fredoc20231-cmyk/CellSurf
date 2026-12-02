# CellSurf scientific interface and reliability upgrade

The application provides an original teal biomedical reference shell, actual gene-record browsing, structured RNA records, complete measured-expression tables, six-record comparison, local cohort analysis, release quality, and methods/help resources. It is a research application, not a validated surface-protein atlas or clinical decision system.

## Interface and connected workflows

The refined masthead uses an original membrane/receptor mark, prominent symbol search, compact resource navigation, contextual breadcrumbs, and a discoverable **Data & quality** resource. The catalog adds a focused search hierarchy, removable URL-backed filter chips, actual unique category counts, explicit export scope, semantic record links, and keyboard-scrollable scientific tables. Search, filters, sorting, pagination, cross-page selection, and comparison settings remain URL-restorable.

Record pages include a structured evidence-availability matrix. Measured RNA, partial/missing RNA, plasma-membrane localization, extracellular accessibility, reagent validation, and clinical suitability are distinct domains. Missing observations are not negative findings. No fabricated database counts, live-data labels, login controls, universal scientific scores, or unsupported surface-validation badges are displayed. External NCBI and Human Protein Atlas links are navigation aids, not imported verified evidence.

## Reference integrity and reproducible research reports

The original bundled snapshot is validated before profiles are generated. Validation rejects noncanonical/colliding identifiers, duplicate categories, unexpected measurement keys, empty/oversized structures, and nonfinite or negative TPM. Omitted and null observations stay missing; observed zero remains observed. Client API validation independently checks duplicate categories and summary consistency against complete measured values.

`GET /api/reference-release` exposes a versioned manifest with canonical SHA-256, digest-linked release identity, actual coverage, content checks, and scientific-release blockers. Evidence responses preserve their JSON contracts and identify the release using `X-CellSurf-Reference-Release`. Current coverage is 41 genes, 54 categories, two cultured categories, 2,214 observed values, and zero missing values. These counts describe only the small bundle.

The canonical parsed-snapshot digest is `18cdeb50521b02b18d18d5c3d2164862bce0cad757ce6653730ea6d9a9ade107`. It is intentionally distinct from the raw JSON-file hash. Canonical serialization sorts object keys and preserves array order; it rejects non-JSON values and silent serialization coercions. A content fingerprint does not authenticate the declared upstream source.

JSON research reports retain complete reference records, export scope and allowlisted view context, release identity, methods, limitations, and a separate canonical payload SHA-256. Reports are available for all filtered results, selected records, individual records, comparisons, and the complete release. Export refetches the catalog and rejects mismatched release headers or records changed since the displayed view. CSV exports remain available and retain complete category measurements.

Local report verification accepts files up to 5 MB, prevents superseded reads from replacing current results, and keeps only a result summary in component state. The file is not uploaded or retained by CellSurf. Reference reports do not include local cohort patient rows or identifiers. An unkeyed checksum can detect inconsistency but does not establish authorship or scientific validity; someone modifying a report can recalculate its checksum.

`pnpm validate:reference` reports technical integrity and explicit unresolved scientific gates. `pnpm validate:reference --scientific` deliberately exits nonzero while source provenance, licensing, surface evidence, and clinical benchmarks remain unresolved. `pnpm check` provides a repeatable typecheck/test/reference-integrity/build command.

## Preserved reliability and privacy fixes

The local cohort workspace retains race-safe file reads, bounded inputs, validated numeric controls, complete-case pair denominators, and aggregate exports with settings but no raw patient rows. Cohort, quantile, Wilson, Pareto, and pair functions have extensive edge-case regressions. Missing observations are never negative detection or imputed zero.

The backend imports only supported modules; historical simulated target, refresh, learning, and surface-explorer APIs remain HTTP 503. Active APIs have bounded bodies, sanitized errors, JSON 404s, and service-only health. Production retains Express 5-compatible SPA/static routing, validated ports, missing-asset 404s, and graceful shutdown. Netlify rewritten paths and request streams have regression tests. Unconfigured contact delivery remains unavailable; failures are not reported as success, and contact PII is not retained or logged.

The pinned pnpm lockfile, lifecycle permissions, and compatible dependency-security overrides are preserved. Secrets and build outputs are not committed. The previously tracked `.env` was removed from the current Git tree, not historical commits. The Docker context includes required backend and scientific source files.

## Verification

The final integrated `pnpm check` passed **403 tests across 25 files**, TypeScript checks, reference-integrity validation, and both Vite client/server production builds. Frozen-lockfile installation passed, and the audit of production/development dependencies reported **zero known vulnerabilities** at verification time.

HTTP checks confirmed the release manifest and evidence catalog return 200 with matching release identity and coverage. The release page and complete page-route manifest are served by managed Preview. The production bundle was also tested outside the source directory without runtime source-data paths; release/profile/catalog APIs and headers worked. Existing Node/Netlify regressions cover routing and body handling. The bundled JSON and two article TSV files retain identical raw SHA-256 hashes.

No browser-based visual audit, actual Docker image build, live Netlify deployment, live upstream accession audit, or production publication was performed as part of this refinement. A saved source checkpoint, build, API health response, or test pass must not be treated as scientific validation or proof of a deployment.

## Scientific work still required

Independently authenticate pinned upstream files and accessions, resolve source-license and retrieval provenance, integrate verified gene/protein/isoform mapping and context-scoped surface/reagent evidence, and establish independent benchmarks. Ontology integration, instrument-aware panel optimization, scalable server search, and durable saved work remain additional platform work. Production contact protection requires a distributed gateway limiter.

Use `BUILDER_INTERFACE_BRIEF.md` for the original professional interface handoff and `SCIENTIFIC_PLATFORM_REQUIREMENTS.md` for the advanced evidence model. Do not restore simulated evidence or promote RNA candidates into validated surface markers to make future features appear complete.

## Final integration review findings

The read-only review identified an all-filtered report completeness gap across release changes. Export now recomputes the full filtered result set from the fresh catalog using the same effective query, category, threshold, sort, and cultured-category settings as the UI, and rejects a changed set rather than silently omitting newly matching records. Explicit selected-record exports retain their subset scope.

Final HTTP checks also found a Vite Preview allowlist defect: the root HTML entrypoint was excluded even though APIs and production builds worked. The allowlist now permits only the exact root `index.html` in addition to client/shared source, retaining root-configuration, backend, and secret restrictions. Real Vite HTTP regressions cover home, catalog, release, and record routes plus blocked filesystem requests. Report contexts canonicalize supported lowercase/encoded/trailing-slash routes while rejecting external and malformed paths.

## GitHub source delivery

The tested refinement was pushed to the existing `fredoc20231-cmyk/CellSurf` main branch without force or history rewriting. GitHub API verification matched implementation commit `d9508dab9c848b6f242c3f8722094be4a5cc8234`; the GitHub clone's full tree matched the tested Manus-managed checkpoint. A following documentation-only commit records completion. Source delivery and a managed checkpoint do not publish the application.

## Requested seven-section left-panel extension

The primary left menu now uses **Home, Database, Analysis, Visualizations, Surface Explorer, Documentation, Help**, in that order. The original teal masthead, accessible mobile menu, global gene search, and contextual navigation are retained. Home is a dedicated search and actual-coverage dashboard; Database and existing record, comparison, evidence, and release resources remain available. Analysis directly renders the supported local/reference workspace at `/analysis`, without a redirect.

Visualizations uses actual bundled category-level RNA values, with profile/heatmap views, explicit linear/log1p mapping, one shared heatmap domain, cultured-category exclusion, round-trip numeric table text, and complete-record exports. Missing observations and measured zero remain distinct. Unsupported or oversized URL requests fail visibly rather than producing a partial plot.

Surface Explorer reuses the catalog's exact search, measured-category TPM, descriptive specificity, cultured-category, and sorting semantics. Cross-page selections, real record navigation, bounded comparison, and complete all-filtered/selected exports are connected. The evidence matrix and scoped missingness state explicitly that RNA does not establish membrane localization, extracellular accessibility, reagent validation, druggability, or clinical suitability.

**Total Targets** uses the actual available reference-record count. **Druggable** is **Not evaluated**, not zero. The requested **10,245** and **3,182** are preserved separately as **unverified requested figures, not loaded catalog totals**. This qualification is an implementation choice required by the absence of a dataset supporting those figures; it is not evidence that the user supplied or approved a biological classification. The seven-section interface does not manufacture records to satisfy the requested numbers.

### Extension verification

The integrated `pnpm check` passed **511 tests across 35 files**, TypeScript checks, bundled reference-integrity validation, and both client/server production builds. Frozen-lockfile installation and the complete dependency audit passed with **zero known vulnerabilities**. Changed source files pass Prettier and `git diff --check`.

HTTP checks confirmed all seven requested SPA paths and exact route-manifest labels return 200, the catalog contains 41 actual records with a matching release header/fingerprint, and the historical Surface Explorer API remains 503. The raw biological JSON and both article TSV SHA-256 hashes are unchanged. `upstreamAuthenticated` and `scientificReleaseReady` remain false, as required by the unresolved scientific gates. No browser-based visual audit or production publication was performed for this extension.

A targeted read-only integration review found no confirmed important blockers in the seven-section design, metric boundaries, numeric mappings, catalog filtering, report completeness, or cohort privacy. Its independent focused regression run passed **127 tests across 12 files**. This is code/test evidence, not upstream scientific authentication or a browser-based visual audit.

### Extension GitHub delivery

The seven-section implementation was pushed normally to the existing `fredoc20231-cmyk/CellSurf` main and independently verified through the GitHub API at `2cbcd38903ea9d9ef9f9a2b03bb1220d8a64b06c`. Its full Git tree `eb0374e7ce2faa13641fa1683c20a9a5b44951fc` matches tested managed checkpoint `6285ca71d0876d2929da5507ffa2af2e119e2b59`. A following documentation-only commit records the completed outcomes. The connector transport still returned 403, so the already authorized credential was used only in process memory and operation-scoped child environments, not saved to source or Git configuration. No force push, history rewrite, repository switch, or publication was performed.
