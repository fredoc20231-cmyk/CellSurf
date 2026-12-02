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
