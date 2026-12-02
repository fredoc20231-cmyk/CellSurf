# CellSurf: professional scientific interface build brief

This brief is ready to paste into the interface builder for the existing CellSurf application. The user named **bilder.io**; if they mean **Builder.io**, use its repository-connected Builder Code workflow. The design requirements below are independent of the builder product.

**Repository:** https://github.com/fredoc20231-cmyk/CellSurf

**Repository-specific status:** Repository access was granted during this task and the application was inspected and upgraded. The supported implementation includes a left-panel research shell, distinct Home, Database, Analysis, Visualizations, Surface Explorer, Documentation and Help resources, plus records, comparison and release quality. It remains a bundled GTEx v8 RNA-only reference; this brief includes further platform requirements that are not all implemented. The builder must preserve that distinction.

## Existing implementation to preserve

Use React 18, TypeScript, Vite, Tailwind 3, Radix components, React Router, React Query, and Express 5. Prefer the pinned pnpm toolchain. Keep `client/components/Layout.tsx` and `client/global.css` as the current original teal scientific design foundation. Supported pages are `client/pages/ReferenceDatabase.tsx`, `ReferenceDetail.tsx`, `ReferenceCompare.tsx`, `ReferenceMethods.tsx`, `ReferenceHelp.tsx`, and `Evidence.tsx`; the latter is decomposed into `client/components/evidence/`.

The API contracts are `GET /api/evidence` and `GET /api/evidence/:gene`. The current catalog is a small complete array, so search/filter/pagination are client-side. `client/lib/reference.ts` validates response shapes; `client/lib/catalog.ts` implements tested search semantics. Preserve URL-restorable filters and explicit all-filtered versus selected exports. Local cohort data must stay in browser memory, and raw patient rows must not appear in aggregate exports.

The implemented `/release` page and `GET /api/reference-release` expose a deterministic canonical bundled-content SHA-256, actual coverage, structural checks, provenance gaps, and scientific-release blockers. Preserve the distinction between content integrity and upstream authenticity. Do not turn a passed checksum into a source-verified or surface-validated badge. Evidence responses identify their release in `X-CellSurf-Reference-Release` without changing the profile/array bodies.

`ResearchReportButton.tsx` and `client/lib/researchReport.ts` export complete reference records with release identity, view context, methods, limitations, and a canonical payload checksum. Exports reject stale mixed-release data; existing CSV actions remain available. Local report verification on `/release` runs in browser memory with a 5 MB limit and superseded-read protection. Do not upload selected files or add their names, raw rows, or identifiers to reports. A matching unkeyed checksum is not authorship or biological validation.

Do not restore the old simulated pages or unverified target rankings. The historical target, live-refresh, learning, and surface-explorer APIs are intentionally quarantined. Future surface-protein, antibody, ontology, and instrument-aware panel features require actual evidence and backend contracts before being exposed.

For the next visual refinement, prioritize the existing catalog/filter hierarchy, record-section navigation, readable comparison matrices, coherent local-analysis tables, responsive filter interactions, and accessible loading/error states. Add no fabricated counts, live-data labels, login controls, or therapeutic confidence scores. Refer to `README.md` and `SCIENTIFIC_RELEASE.md` for the implemented scope.

### Required left-panel navigation and metrics

Use a persistent desktop left menu and an original compact scientific masthead. The primary labels and routes must be exactly: **Home** `/`; **Database** `/database`; **Analysis** `/analysis`; **Visualizations** `/visualizations`; **Surface Explorer** `/surface-explorer`; **Documentation** `/docs`; **Help** `/help`. Keep Compare and Data & quality as secondary tools. Do not replace the requested sections with redirects or restore the historical simulated pages. On mobile, use a clearly labelled collapsible panel with keyboard controls.

Home is a real search/coverage dashboard. Analysis connects the existing browser-local reference/cohort tools. Visualizations displays actual category-level RNA with labeled scales, legends, missingness, exact tables and complete exports. Surface Explorer filters RNA candidates and exposes evidence gaps; it does not certify surface localization, accessibility, antibody validation or druggability.

Display **Total Targets** with the actual available bundled gene-record count and its scope; **Druggable** stays **Not evaluated** until supported data exists. The supplied figures **10,245** total targets and **3,182** druggable must remain explicitly labelled **Requested figures — unverified, not loaded catalog counts**. Never turn them into factual database totals merely to resemble a larger atlas.

## Connect the existing application

If using Builder.io, open Projects and use **Import project** or **Connect Repo**, depending on the interface version. Authorize access to CellSurf, select the repository, and complete the repository setup before requesting application changes. Let setup detect the existing framework, package manager, app directory, and development command; correct any inaccurate assumptions. Builder's official documentation describes these repository-connected workflows. [1] [2]

Set the project's commit mode to **Pull Requests** or **Draft Pull Requests**, then create a feature branch such as `feat/scientific-interface`. Use **Send PR** after reviewing the generated changes. Do not merge or deploy automatically. Builder supports generating changes against the connected application and submitting them as a pull request. [1] [2]

Paste the following implementation brief after setup is complete.

---

## Paste-ready implementation prompt

You are improving the existing CellSurf repository, not creating a disconnected demonstration website. Build a professional, research-grade interface for finding, evaluating, and comparing cell-surface markers.

The visual direction is **a modern scientific database inspired by NCBI's clarity and information hierarchy, with an original CellSurf identity**. Borrow its search-first approach, stable identifiers, visible provenance, compact result controls, and structured record pages. Do not copy NCBI branding, logos, government banners, exact colors, page layouts, or wording. CellSurf must not suggest affiliation with NIH, NLM, or NCBI.

### 1. Inspect before editing

First inspect the repository's README, package manifests, lockfiles, routes, components, API clients, backend contracts, data models, authentication, and tests. Identify which requested capabilities are implemented, which can be connected to existing data, and which need backend work.

Preserve the current framework, package manager, API contracts, authentication provider, database, and deployment conventions unless a specific change is necessary and explained. Reuse existing components where appropriate. Do not overwrite working scientific algorithms or seed production data to make a screen appear complete.

Implement the interface against real endpoints. If a required endpoint is absent, introduce a typed adapter boundary and document the missing contract. Hide the unsupported action or disable it with a clear explanation. Demonstration fixtures may be used in development or tests only, with a persistent **Demo data** label; never silently substitute fixtures after a production request fails.

### 2. Product character and visual system

CellSurf should feel precise, calm, credible, and purpose-built for researchers. It is a database and analysis workspace, not a marketing landing page.

Use a light theme with these starting design tokens. Adjust specific combinations when necessary to meet contrast requirements:

```css
--cs-ink: #183044;
--cs-brand: #006d77;
--cs-brand-hover: #00545c;
--cs-link: #185f91;
--cs-canvas: #f5f7f9;
--cs-surface: #ffffff;
--cs-border: #d5dee5;
--cs-muted: #536574;
--cs-positive: #246b49;
--cs-warning: #855400;
--cs-critical: #a62e39;
--cs-focus: #185f91;
```

Use Source Sans 3 for the interface when available, with an existing suitable sans-serif font or system font as fallback. Use IBM Plex Mono or a system monospace for accessions, gene symbols where appropriate, and query syntax. Body text should normally be 16px; compact table text may be 14px when readable. Use a restrained 4px spacing scale, modest 4–6px corner radii, fine borders, and little or no shadow.

Create an original CellSurf wordmark paired with a simple membrane-and-receptor mark. Avoid DNA-stock imagery and government-like seals. A narrow teal accent, well-aligned metadata, and a consistent evidence indicator system should be the signature visual elements. Do not use giant gradient heroes, glassmorphism, oversized cards, animated particles, carousels, or decorative charts.

Use brief functional copy: **Search surface markers**, **Inspect supporting evidence**, **Compare selected markers**, and **Export results**. Avoid claims such as “clinically validated” or “AI verified” unless the underlying record actually supports them.

### 3. Shared application shell

Create a compact top header with the CellSurf wordmark and persistent search field, paired with a desktop **left menu panel**. Use the exact primary navigation order **Home, Database, Analysis, Visualizations, Surface Explorer, Documentation, Help**. Keep **Compare** and **Data & quality** as secondary resources. Introduce cell-type, panel, or saved-work resources only when supported and separately requested; do not replace the requested primary menu with them. Public browsing should not require login; request login for private or account-specific actions only if the existing application supports it.

Below the header, use breadcrumbs, a clear page title, and compact contextual actions. Show the current CellSurf dataset release and its release date where supplied by the backend. A source's retrieval date, its own update date, and CellSurf's release date are distinct fields; do not display today's date as “last updated.”

Use a full-width results workspace rather than a centered landing-page card grid. On desktop, a left filter rail of about 248px sits beside the main results region. A small context inspector can open at the right when a user requests it; do not force three cramped columns on every screen. On mobile, filters move to a labeled drawer and dense results remain usable through controlled horizontal scrolling or an accessible summary-list view.

### 4. Search-focused entry page

Lead with the title **Cell-surface markers, with evidence in context** and one sentence explaining the resource. Place a prominent search form directly below it.

Support search by gene symbol, antigen or CD name, protein accession, cell type, tissue, and supported ontology identifier. The search-domain selector should list only real searchable domains. Provide autocomplete grouped by entity type and species so a user can distinguish a gene, a protein, a complex, and a cell-type match.

Present a few labeled example queries drawn from actual supported records. Put links to **Advanced search**, **Search help**, and **Browse by cell type** beside the form. Add concise links to data sources and methods below; avoid marketing sections, fake testimonials, and fabricated database-size counters.

Provide a structured advanced-search builder with field, operator, value, and AND/OR groups if the backend supports these operations. Display a query preview matching the actual API grammar. Do not accept or advertise NCBI field-tag syntax unless CellSurf implements it. Invalid syntax must produce a helpful field-specific message, not an empty-results screen.

### 5. Marker search results

The results toolbar must show the query, total filtered matches when known, active-filter chips, sort control, list/table view switch, column visibility, and export actions. Pagination must be server-backed where the existing API supports it. Changing filters resets pagination while preserving the query.

Use meaningful filters for species, cell type, tissue, disease or condition, marker entity class, evidence modality, membrane localization, extracellular-accessibility evidence, and source. Only expose filters supported by real data. A CD designation is optional; not every surface marker has one, and some designations refer to entities that cannot be represented as a single gene.

Default result fields should include:

- Marker name and stable CellSurf identifier.
- Gene or protein identifier when applicable, plus CD alias when known.
- Species and the relevant cell-type/tissue context.
- Surface-evidence category and a short explanation.
- Supporting and conflicting evidence counts, scoped to the displayed context.
- Source or provenance link.

Use additional optional fields rather than making the default table impossibly wide. Never aggregate all species or all tissues into a misleading single certainty label.

Selecting a row opens the marker record. Separate selection checkboxes from navigation. A visible selection bar supports **Compare**, **Add to panel**, and **Export selected** when those operations are available. Distinguish “selected on this page” from “all matching results”; never silently export only the loaded page. Show export scope before starting a large export.

Keep query, filters, sort, page, and view state in the URL. Back/forward navigation must restore the same state. A shared URL should reproduce the public query, with the dataset release included where supported.

### 6. Evidence-rich marker record

Build a record page with a title, aliases, stable identifiers, species, source links, and an explicit entity type. Do not assume every record is a protein-coding gene: handle proteins, complexes, and other antigen entities if the source model supports them.

Use a compact context selector for cell type, tissue, disease or condition, and assay when available. Keep the selected context visible while the user moves through the page.

Use these sections, implemented as anchored sections or accessible tabs according to the existing routing conventions:

**Overview.** Show what the marker is, what the current evidence supports, the relevant biological context, and limitations. Keep three concepts separate: RNA association, plasma-membrane localization, and evidence of extracellular detection on intact cells. A transcriptomic association alone must not receive a “surface validated” badge.

**Evidence.** Show claim-level entries with evidence modality, assay, measured entity, species, cell type, tissue, condition, result, study or dataset accession, source locator, curation status, and applicable dates. Permit filtering by evidence type and opening the source. Distinguish primary experimental evidence, secondary database annotation, computational prediction, and unreviewed extraction. Show conflicting and negative findings alongside support; absence of evidence is not a negative result.

**Expression.** If measured expression is available, show a cell-type/tissue heatmap or dot plot with an explicit legend, units, assay, dataset, normalization, and missing-data state. Keep RNA and protein measurements separate. Never fabricate a UMAP, specificity percentage, or intensity value. “Not measured” and measured zero must look different. Offer a tabular alternative.

**Localization & accessibility.** Display source-supported membrane topology, extracellular domains, isoforms, and direct surface-accessibility evidence. Separate prediction from observed detection. Where relevant, include the clone or epitope and whether the assay used viable, fixed, or permeabilized cells. Unknown fields remain unknown.

**Reagents.** If real reagent data exists, include antibody clone, target specificity, species reactivity, application, fixation compatibility, conjugate, catalog identifier, RRID when supplied, and evidence source. Vendor availability or a vendor statement is not independent validation.

**References & provenance.** Link to publication and dataset accessions, original sources, licenses, release versions, and import/curation history. Put context-specific limitations near the findings they qualify, not only in a footer disclaimer.

Provide **Compare**, **Add to panel**, **Export record**, and **Copy citation** only with real behavior. The citation should include the stable record identifier, selected release, and appropriate source citations.

### 7. Cell-type and tissue explorer

Offer a searchable ontology-aware tree or hierarchical list with breadcrumbs. Show canonical labels and identifiers alongside aliases. Users should move from a species and tissue to relevant cell populations and their evidence-backed markers.

A marker associated with a cell type is not necessarily specific to it. Clearly distinguish positive markers, exclusion candidates, and uncertain associations when such evidence is available. Comparing a target population to background populations must show the selected context and supporting measurements.

### 8. Comparison workspace

Allow side-by-side comparison of a manageable number of markers, with a stated limit. Compare species/context, surface evidence, localization, measured expression, study support, conflicting findings, and reagent metadata. Preserve the provenance of every displayed value.

Use an accessible comparison matrix with sticky labels and optional “show differences” filtering. Export the comparison with the selected marker identifiers, query/context, and dataset version. Do not combine heterogeneous assay units or source-specific reliability labels into a universal numerical score.

### 9. Panel workspace

If the existing backend supports panel work, provide a research panel workspace with target population, background populations, tissue, species, intended assay, and selected inclusion/exclusion markers. Show evidence coverage and known ambiguities. Save and export panels through the actual persistence layer, or explicitly label local-only storage.

Do not call a marker list an optimized flow-cytometry panel. Instrument-specific fluorophore assignment requires laser/detector configuration, reagent availability, and appropriate compatibility data. If those inputs and a validated algorithm are absent, label the feature **Candidate marker panel** and state that experimental validation is required. Do not display invented spillover, sensitivity, or purity predictions.

### 10. States, accessibility, and performance

Provide distinct initial, loading, empty, partial-data, error, unavailable-source, and stale-cache states. A failed request must not look like zero results. Preserve the previous results during a retry when safe, identify that they may be stale, and expose a retry action. For unavailable sources, show what remains available and the last successful retrieval date when known.

Meet WCAG 2.2 AA as an implementation target. Use semantic landmarks, skip navigation, proper form labels, keyboard-operable filters, visible focus, accessible dialogs, sortable-column announcements, and non-color-only evidence labels. Ensure charts have a text/table alternative and honor reduced-motion preferences. Controls should have comfortable pointer targets even in compact mode.

Debounce autocomplete; cancel superseded requests so an older response cannot overwrite a newer search. Use server pagination or controlled virtualization for large result sets without breaking accessibility or export scope. Do not load the entire scientific database into the browser or add large decorative dependencies.

Never expose secrets in client code. Preserve authorization checks for private saved work. Escape untrusted source content, validate external links, and keep data-access logic out of presentational components. Never send private uploaded research data to an external service without a separately approved integration and clear user disclosure.

### 11. Component and implementation structure

Adapt naming and file locations to the repository. Separate an `AppShell`, `GlobalSearch`, `AdvancedSearchBuilder`, `FilterRail`, `ResultsToolbar`, `MarkerResults`, `EvidenceBadge`, `ContextSelector`, `MarkerRecord`, `EvidenceList`, `ExpressionView`, `ComparisonWorkspace`, `PanelWorkspace`, and reusable loading/error/empty components.

Put design tokens in one maintained location. Put validated API types and adapters in the existing data-access layer, not inside individual components. Separate user workspace state from immutable scientific release data. Document missing fields rather than filling them with arbitrary values.

Implement in coherent changes: shared shell and tokens; search/results and record pages; comparison and any supported panel workspace; then accessibility and responsive refinements. Keep unsupported future capabilities clearly distinguished from completed functionality.

### 12. Acceptance and handoff

Run the repository's actual lint, typecheck, tests, and build commands. Verify search, filters, URL restoration, marker navigation, real error states, context selection, comparison, and export scope using the project's supported test approach. Include keyboard and responsive checks. Add regression tests for any new query or data-adapter behavior.

Deliver a pull request with the changed files, screenshots if your environment supports them, commands run and their results, and a short list of remaining backend dependencies. State which features use real data and which remain disabled. Do not describe the application as production-ready merely because it builds. Do not merge, publish, replace the database, or run destructive migrations automatically.

---

## Why this design direction fits CellSurf

NCBI Gene exposes search, advanced search, filters, report formats, identifiers, source links, and structured biological records. Those information-navigation principles are appropriate references without copying its identity. [3] [4] The Human Protein Atlas provides distinct RNA/protein and subcellular-localization views, while CellMarker records species, tissues, cell types, marker types, and supporting methods. These references support an evidence-in-context interface rather than a simple list of gene names. [5] [6]

## References

[1]: https://www.builder.io/c/docs/projects-git-providers "Builder Code: connect repositories and create pull requests"
[2]: https://www.builder.io/c/docs/get-started-builder-code "Get started with Builder Code"
[3]: https://www.ncbi.nlm.nih.gov/gene/ "NCBI Gene database entry page"
[4]: https://www.ncbi.nlm.nih.gov/gene/930 "NCBI Gene: human CD19 record and evidence navigation"
[5]: https://www.proteinatlas.org/ "Human Protein Atlas: RNA, protein and localization resources"
[6]: https://pmc.ncbi.nlm.nih.gov/articles/PMC9825416/ "CellMarker 2.0: curated markers and contextual metadata"
