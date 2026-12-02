CellSurf should be an **evidence-centered platform, not a gene list labeled “surface markers.”** Its core domain objects should be molecular entities, biological contexts, assay observations, evidence-backed claims, reagent validations, and panel hypotheses. These advanced-domain recommendations go beyond the current bundled RNA-only release. They are requirements for future evidence integration, not claims that those capabilities are implemented.

## Separate expression, localization, and accessibility

Maintain distinct claims for RNA expression, protein detection, plasma-membrane localization, extracellular topology, and binding accessibility on intact live cells. Transcriptomics can nominate candidates but does not establish surface protein abundance, location, or proteoform. The original Cell Surface Protein Atlas explicitly distinguishes transcriptomic hints from direct measurement at the cell surface. [1]

A membrane annotation must not automatically become a live-cell marker claim. Require evidence for the relevant extracellular region and, for antibody-based use, the particular reagent under the stated staining conditions. Keep secreted proteins, intracellular membranes, and cytoplasmic-facing membrane-associated proteins distinguishable from extracellularly accessible targets. Predicted topology remains prediction; fixed or permeabilized staining is not sufficient evidence for live-cell accessibility. Antibody validation is application-specific. [2] [6]

Surface Capture mass spectrometry provides evidence for exposed glycans on viable cells, but it preferentially measures N-glycosylated proteins and has sensitivity limits. It does not by itself validate a particular antibody epitope. Display those assay boundaries beside the result. [1]

## Make context part of every claim

Represent a claim as a molecular entity and property linked to a biological context and supporting observations. Require species, tissue or anatomical site, cell type, disease state, and assay; allow explicit unknown values rather than invented specificity. Also retain donor or cohort, developmental stage, activation or treatment, time point, sample preparation, and primary tissue versus cultured-cell status when available.

Default discovery to the requested context. Evidence from mouse, a tumor cell line, another tissue, or a stimulated population must not silently become evidence for healthy human primary cells. Orthology and ontology-parent matches can broaden discovery, but should remain visibly transferred or broader-context evidence, not direct observations. GO annotation extensions demonstrate the importance of preserving biological context alongside an assertion. [3]

Use stable molecular identifiers rather than gene symbols as keys: species-aware gene identifiers and protein accessions, with isoform or proteoform identifiers where evidence resolves them. Keep CD names and historical symbols as aliases, and retain ambiguous gene-to-protein mappings instead of forcing a one-to-one match.

For biological context, use NCBITaxon for species, CL for animal cell types, UBERON for anatomy, and MONDO for disease; use a separate explicit normal or healthy state. Use GO for localization and ECO for evidence types, with EFO assay terms where suitable. These choices align with CL interoperability, GO evidence mappings, and official CELLxGENE context conventions; CellSurf should not copy a transcriptomics-only schema as its complete assay model. Store ontology release versions, source labels, mapping provenance, and obsolete-term replacements. [2] [4] [5]

## Preserve observations, provenance, and non-detection

An observation should retain its value, units, detection threshold, normalization, controls, biological and technical replicate structure, and assay-specific quality metrics. RNA counts, fluorescence intensity, and mass-spectrometry abundance must not be treated as interchangeable measurements.

Each claim should link to the original publication or dataset accession, relevant figure or record, source release, extraction date, and curator or computational method. Preserve the distinction between direct assay, inference, prediction, and author statement. GO explicitly records evidence type and references; its annotation rules reject retracted publications. CellSurf should likewise flag retractions and corrections while retaining an auditable history of superseded claims. [2] [3]

Distinguish **not tested, not detected, inconclusive, and explicit evidence against a claim**. Non-detection requires assay and sensitivity context; it is not universal absence. Missing GO annotations follow an open-world assumption, and GO’s NOT modifier must not be manufactured from a failed or inconclusive assay. Preserve imported NOT assertions separately from experimental non-detection. Surface Capture maps are also incomplete, so an absent atlas entry is not a negative marker. [1] [3]

## Show confidence without false precision

Assess confidence separately for identity, surface localization, extracellular accessibility, reagent specificity, context match, and cell-type discrimination. Provide reasons and conflicts, not an unsupported percentage. An excellent RNA association can coexist with unknown surface accessibility.

Count independent experiments and studies, not database entries: the same paper mirrored in several resources is not independent corroboration. Preserve disagreements rather than averaging them away. Label rule-based rankings as evidence-support scores; use probability language only after calibration against appropriate held-out experimental outcomes. GO evidence codes describe support type, not a calibrated probability of marker usefulness. [2]

## Treat panels as experimentally testable hypotheses

Separate biological marker selection from instrument-compatible antibody–fluorophore assignment. A panel must specify its target population, competing populations, inclusion and exclusion logic, species, specimen preparation, and intended use. Marginal expression in separate datasets does not prove same-cell co-expression or combination specificity. Estimate discrimination only against explicit comparator populations and label missing comparator coverage.

Reagent records should capture clone, product and lot when known, epitope, species reactivity, conjugate, titration, and application-specific validation. A multicolor recommendation also depends on instrument configuration, antigen density, co-expression, spillover spreading, compensation or spectral unmixing, and appropriate controls. Expert flow-cytometry guidance requires systematic panel design and empirical validation, and documents preparation-dependent marker and conjugate effects. [6] [7]

Return ranked candidate panels with unresolved assumptions and required validation, not “optimal” or guaranteed panels. Include viability and specificity controls, single-stain controls, and fluorescence-minus-one controls where needed for gating. A computational panel is not proof of sorting purity, diagnostic performance, or therapeutic safety. CellSurf should reserve “validated” for a named panel, protocol, population, and measured outcome—not a universal property of a marker. [7]

Author: Manus AI

## References

[1]: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0121314 "Bausch-Fluck et al. A Mass Spectrometric-Derived Cell Surface Protein Atlas, 2015"
[2]: https://geneontology.org/docs/guide-go-evidence-codes/ "Gene Ontology: Guide to GO evidence codes"
[3]: https://geneontology.org/docs/go-annotations/ "Gene Ontology: Introduction to GO annotations, context, open-world interpretation, and NOT"
[4]: https://obofoundry.org/ontology/cl.html "OBO Foundry: Cell Ontology and interoperability"
[5]: https://github.com/chanzuckerberg/single-cell-curation/blob/main/schema/6.0.0/schema.md "CZ CELLxGENE: Official single-cell curation schema version 6.0.0"
[6]: https://www.proteinatlas.org/humanproteome/subcellular/method/antibody+validation "Human Protein Atlas: Application-specific antibody validation"
[7]: https://pmc.ncbi.nlm.nih.gov/articles/PMC11115438/ "Cossarizza et al. Guidelines for the use of flow cytometry and cell sorting in immunological studies, third edition, 2021"
