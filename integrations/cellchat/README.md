# CellSurf × CellChat
This adapter runs the upstream GPL-3 CellChat R package, separately installed, not a reimplementation. The browser can import a locally generated result without uploading it. No mock data, AI-created edges or fallback scores are used.

## Local execution
Install R and system dependencies for CellChat, then from repository root:
```sh
Rscript integrations/cellchat/install.R
Rscript integrations/cellchat/run.R input.json result.json
```
Use the pinned upstream commit in install.R; R/OS dependencies are not fully container-locked. Record sessionInfo() and package versions for publication. Current support is non-spatial human or mouse expression; use upstream tools directly for spatial inference and native multi-dataset modelling not exposed here.

Input JSON fields: species ("human" or "mouse"), minCells (integer 10–100), genes (unique official species gene symbols, in row order), cells (unique de-identified identifiers, in column order), groups (one label per cell), expression (array of rows of normalized nonnegative numeric gene expression, same order). Prepare normalized expression upstream, not raw counts. No cell identifiers or matrix values are in result exports. Limits: 2 million entries, 20,000 genes, 10,000 cells, 2–50 groups each meeting minCells. Dense matrix cap is deliberate. The app validates structure, not normalization or biological suitability. CellChatDB is selected by species, triMean, nboot=100, seed=2026, nominal p<0.05. Grouped cells are not independent donors. CellChat probabilities are inferred RNA-based communication, not binding affinity or demonstrated signalling.
 
## Optional server execution
Default disabled. For a trusted private Node deployment with R installed, set CELLSURF_CELLCHAT_ENABLED=1, CELLSURF_CELLCHAT_TOKEN to a random secret of at least 32 characters, and CELLSURF_CELLCHAT_SCRIPT to an absolute path to run.R. Use HTTPS, private network access and infrastructure-level rate/resource limits. Never use on a public unauthenticated instance or Netlify/serverless. The token is manually entered, not saved by the app. One concurrent process per instance; five-minute timeout (lowerable with CELLSURF_CELLCHAT_TIMEOUT_MS, never raised) enforced by killing the runner's whole process group; temporary input/output cleanup; no fake fallback. Server status indicates configuration only, not runtime qualification. The stock Docker image does not install R. Use local execution/import if server is unavailable.
 
## Results
Open Communication from the research navigation. Import result.json, filter ligand/receptor, pathway and sender/receiver, inspect counts and pathway results, download filtered CSV or complete JSON. Human receptor lookup opens the existing CellSurf catalogue; absence does not establish absent protein. Complexes are not silently resolved to individual genes. Imported files are schema-checked but not authenticated. This integration is research-only. Do not infer membrane accessibility or efficacy from RNA.

## Descriptive condition comparison
Open `/communication/compare` and import two independent result envelopes. Exact species, package version, upstream commit, settings and group names must match; identical input hashes and duplicate edge keys are rejected. Shared interaction probability differences are B minus A; an edge missing from either thresholded report remains unreported, not zero. The CSV retains missingness. This is not a donor-level differential test or a substitute for CellChat multi-object inference. Ensure matching normalization and experimental design independently.

## Browser input preparation
Use the TSV preparation controls in `/communication` to load a normalized gene-by-cell matrix and `cell`/`group` metadata. Metadata is aligned by exact cell ID, never row position; missing, duplicated, nonnumeric and oversized inputs are rejected. Data stays in browser memory until explicit authorized execution. Export the validated input JSON for local R execution. The native qualification workflow checks package installation and script syntax separately from scientific validation.

## Local Seurat, SingleCellExperiment and AnnData conversion
For trusted local objects only, run `Rscript integrations/cellchat/prepare-object.R seurat object.rds cell_type human input.json` (or `sce` for a SingleCellExperiment RDS, `h5ad` for AnnData). Install the corresponding R packages first. Seurat uses the RNA data layer; SCE/AnnData requires an explicitly named logcounts assay. No raw counts or X are silently assumed normalized. The same matrix and group bounds apply. The converter replaces cell IDs with sequential identifiers; group labels must also be de-identified. The native qualification workflow attempts an exact public human-skin tutorial file lookup through the upstream Figshare project, checksum verification, a deterministic 60-cell subset and the actual R pipeline. Failure is visible and no substitute data is used.
