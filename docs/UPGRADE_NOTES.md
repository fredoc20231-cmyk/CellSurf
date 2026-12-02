# CellSurf scientific interface and reliability upgrade

The application now has an original teal scientific shell, actual gene-record browsing, structured RNA evidence records, complete measured-expression tables, a six-record comparison workspace, and supported methods/help pages. Historical navigation no longer sends every link to the same workspace. Search, filters, pagination, selection, and comparison settings are URL-restorable. Reference exports explicitly cover all filtered or selected complete records rather than only the displayed page.

The header no longer advertises fabricated database counts, an unsupported live-data connection, or a nonfunctional login. Record pages distinguish bundled RNA measurements from unmeasured surface localization, extracellular accessibility, disease/cell-type discrimination, antibody validation, and therapeutic suitability. Source authentication and identifier gaps remain explicit.

The local cohort workspace is decomposed into maintainable components. File-reading races and stale results are prevented; numeric controls validate finite inputs; aggregate exports include analysis settings but exclude raw patient rows and identifiers. Cohort/quantile/Wilson/Pareto/pair functions have extensive edge-case tests. Incomplete pairs count all observed patients lacking either or both requested genes; missing observations are never negative detection.

The backend imports only supported active modules and keeps historical simulations quarantined. API requests have bounded bodies, sanitized errors, JSON 404s, and service-only health. Production uses Express 5-compatible SPA fallback, proper missing-asset responses, validated ports, and graceful connection shutdown. Netlify path rewriting and request streams have regression tests. Unconfigured contact delivery reports unavailable; provider failures are not reported as success, and contact PII is not retained or logged.

The toolchain and runtime dependencies were updated with a reproducible pnpm lockfile. Compatible security overrides and required lifecycle permissions live in `pnpm-workspace.yaml`. Current environment values and build output are not committed; `.env.example` documents safe optional configuration. The previous tracked `.env` was removed from the current Git tree, not from historical commits. The Docker context now includes the backend and scientific snapshot rather than excluding required source.

## Verification

The final complete suite passed **249 tests across 12 files**, TypeScript checks, and both Vite client/SSR production builds. The complete production/development dependency audit reported **zero known vulnerabilities** at verification time. The final frontend test-harness cleanup was rechecked separately with nine passing page-render tests and a passing typecheck.

HTTP smoke checks against the actual built Node entrypoint confirmed the home, catalog, record, reference API, health, and route-manifest paths; unknown APIs and missing assets returned 404, and legacy targets returned 503. SIGTERM shutdown completed with exit code 0. Managed Preview HTTP checks passed as well. The bundled JSON and two article TSV data files have identical SHA-256 hashes before and after the upgrade.

No browser-based visual audit, actual Docker image build, live Netlify deployment, upstream accession audit, or production publication was performed. These checks should not be inferred from passing local tests or a saved source checkpoint. The frontend has been code-split to load record and analysis views on demand.

## Scientific work still required

The current reference remains 41 gene-symbol-keyed bundled GTEx v8 RNA profiles across 54 categories, not a comprehensive surface-marker atlas. Independently authenticated source files, source licenses, retrieval metadata, verified gene/protein/isoform mappings, context-scoped surface evidence, antibody validation, ontology integration, instrument-aware panel methods, scalable server search, and durable saved work are additional platform work. Production contact rate limiting also needs a distributed gateway rather than only per-instance protection.

Use `BUILDER_INTERFACE_BRIEF.md` for the professional interface handoff and `SCIENTIFIC_PLATFORM_REQUIREMENTS.md` for the advanced evidence model. Do not restore simulated evidence or promote RNA candidates into validated surface markers to make those future features appear complete.
