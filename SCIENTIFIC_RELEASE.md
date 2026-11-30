# Scientific integrity release candidate
The evidence workspace uses the bundled GTEx v8 normal RNA snapshot (41 genes, 54 categories). It does not assert upstream authenticity, tumor abundance, protein exposure, toxicity or drug efficacy. Missing measurements remain null. The legacy catalogue is unverified and not a therapeutic ranking. Legacy simulated analysis routes are quarantined in this candidate. Historical code remains for audit.

Run: pnpm install --frozen-lockfile; pnpm test; pnpm typecheck; pnpm build; pnpm dev. Open / or /evidence. API: GET /api/evidence and GET /api/evidence/FOLR1. Export the matrix from the workspace.

Release gates: passing CI and browser smoke test; verify upstream accessions and data provenance; deposit versioned source/data with a license approved by the owner. Independent tumor, proteomic, single-cell and therapeutic benchmarks are not yet implemented. Cite the historical manuscript against its original snapshot, not this changed branch.

## Local cohort analysis
Upload JSON in the evidence workspace. Example schema (synthetic test only):
```json
{"study":"example fixture","release":"test","processing":"same TPM pipeline","rows":[{"patient":"T01","group":"tumor","gene":"FOLR1","tpm":12},{"patient":"N01","group":"normal","gene":"FOLR1","tpm":2}]}
```
Use de-identified independent patients, one observation per gene and patient. Paired designs are rejected. Prevalence uses observed tumor patients, Wilson intervals assume independent patients, and the normal Q95 is linearly interpolated. The descriptive log2 contrast uses a pseudocount of 1 TPM in the UI. Small cohorts are not reliable estimates of population tails. No differential-expression significance, protein accessibility or therapeutic safety is inferred. Metadata is supplied by users, not independently authenticated. No upload to server occurs.
