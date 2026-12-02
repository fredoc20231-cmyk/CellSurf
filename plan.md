# CellSurf rigor and research-interface refinement

## Authorized outcome

Extend the existing application into a more reliable, rigorous research platform, with the information clarity of a biomedical reference service but an original CellSurf identity. The existing working search, gene records, comparisons, and local cohort analysis remain the foundation. Do not label the application a validated surface atlas or promise completeness.

## Implementation

Add a validated machine-readable bundled-reference release manifest. A canonical snapshot SHA-256 identifies exact bundled content; structural and numeric checks fail closed. Coverage and missingness are computed from the real snapshot. Integrity, source authenticity, license readiness, and surface evidence remain separate concepts.

Add a release-quality page with actual checks, fingerprint, coverage, evidence availability, and scientific-release blockers. Add complete-record JSON research reports that capture export scope and filters, reference-release identity, evidence limitations, and a verifiable canonical payload checksum. Reports never contain local patient data. Existing CSV exports and API profile/array contracts remain compatible.

Refine the original teal editorial-scientific interface: a compact research masthead, prominent symbol search, resource navigation, contextual breadcrumbs/record navigation, precise labels, and structured evidence availability. Preserve keyboard controls, readable table density, responsive overflow, and truthful unavailable states. No NCBI logo, affiliation language, or copied layout assets.

## Design

Continue the established scientific-editorial design, Source Sans/monospace hierarchy, white and slate surfaces, CellSurf teal identity, restrained borders, and amber for unresolved evidence. Prioritize provenance and measured values over decorative graphics. Interactions stay immediate and explain their scope; animation is limited to existing subtle state transitions.

## Project structure and ownership

- `shared/`: client-safe release schema, canonical serialization, reference validation, and scientific methods.
- `server/`: release fingerprint calculation and supported API; legacy simulated APIs remain quarantined.
- `client/components/` and `client/pages/`: original research interface and release-quality page.
- `client/lib/`: validated API reads and reproducible report/export functions.
- `docs/`: interface handoff, scientific-release limits, and upgrade record.

Biological JSON/TSV source data must remain byte-for-byte unchanged. Reference-content integrity is not upstream authentication. No publication, external biological-data ingestion, user accounts, or persistent patient storage is included in this refinement.

## Requested left-panel application extension

The next authorized refinement uses a persistent desktop left navigation panel and a compact scientific masthead, with exactly these primary labels in order: Home, Database, Analysis, Visualizations, Surface Explorer, Documentation, Help. Keep Compare and Data & quality as secondary research resources. Mobile navigation remains keyboard-accessible and collapsible. Continue original CellSurf teal/ink editorial branding rather than copying NCBI assets or affiliation language.

Home becomes a real research dashboard and search entry point; Database preserves the working catalog; Analysis directly exposes the supported local cohort/reference workspace rather than a redirect; Visualizations becomes an interactive measured-expression workspace with honest units/scales, missingness, exact tables and complete exports; Surface Explorer becomes a real RNA-candidate exploration and evidence-gap workspace, not the historical simulated API. Documentation and Help retain connected methods/privacy guidance. Existing /evidence, /compare, /release, and record routes remain supported.

Sidebar metrics are data-bound: Total Targets describes available bundled gene records, and Druggable remains not evaluated because no supported druggability dataset is present. Preserve the user-supplied numbers 10,245 and 3,182 only in a clearly labelled **Requested figures — unverified, not loaded catalog counts** context; they must not be presented as measured database totals. No source files are invented or altered to satisfy those figures.

New page helpers own deterministic visualization/ranking semantics. Route/report contexts and the static route manifest are extended centrally. All current statistical, API, reference-integrity, export-completeness and privacy safeguards remain intact. Publication is not requested. Keep the existing GitHub history and use a normal push only when authorization still works; never claim push success without remote verification.
