# Scientific integrity release candidate
The evidence workspace uses the bundled GTEx v8 normal RNA snapshot (41 genes, 54 categories). It does not assert upstream authenticity, tumor abundance, protein exposure, toxicity or drug efficacy. Missing measurements remain null. The legacy catalogue is unverified and not a therapeutic ranking. Legacy simulated analysis routes are quarantined in this candidate. Historical code remains for audit.

Run: pnpm install --frozen-lockfile; pnpm test; pnpm typecheck; pnpm build; pnpm dev. Open / or /evidence. API: GET /api/evidence and GET /api/evidence/FOLR1. Export the matrix from the workspace.

Release gates: passing CI and browser smoke test; verify upstream accessions and data provenance; deposit versioned source/data with a license approved by the owner. Independent tumor, proteomic, single-cell and therapeutic benchmarks are not yet implemented. Cite the historical manuscript against its original snapshot, not this changed branch.
