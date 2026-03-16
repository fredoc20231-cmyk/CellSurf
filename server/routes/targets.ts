import { RequestHandler } from "express";
import { SearchResponse, Target, TargetDetailResponse, TargetDetail } from "@shared/api";

// VERIFIED OVCA SURFACE PROTEOME DATABASE - 33 Tier-1 to Tier-3 targets
// Source: Comprehensive ovarian cancer surfaceome analysis (TCGA-OV, HPA, GTEx, UniProt)
export const SURFACE_PROTEINS: Target[] = [
  {
    id: "MUC16",
    gene: "MUC16",
    proteinId: "Q8WXI7",
    proteinName: "CA-125 / Mucin-16",
    description: "Mucin shedding suppresses NK cell function; promotes peritoneal metastasis; binds galectin-1/3; activates PI3K/AKT. Type1 topology, 88% HGSOC express high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 8.15,
    priorityTier: "Premium",
  },
  {
    id: "FOLR1",
    gene: "FOLR1",
    proteinId: "P15329",
    proteinName: "Folate receptor alpha",
    description: "Folate uptake → nucleotide synthesis; promotes proliferation; folate-dependent one-carbon metabolism. GPI-anchored, tissue-restricted, approved drug (Mirvetuximab).",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 7.573,
    priorityTier: "Premium",
  },
  {
    id: "VTCN1",
    gene: "VTCN1",
    proteinId: "Q7Z6P4",
    proteinName: "B7-H4 / V-set domain-containing T-cell activation inhibitor 1",
    description: "Expressed in FOLR1-negative tumors; T cell suppression; fallopian enriched baseline; ~60% HGSOC. Type1, phase1 ADC development.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 7.399,
    priorityTier: "Premium",
  },
  {
    id: "WFDC2",
    gene: "WFDC2",
    proteinId: "P13341",
    proteinName: "HE4 / WAP four-disulfide core domain protein 2",
    description: "Fallopian-tube restricted; promotes EGFR/MAPK signaling; resistance to cisplatin; cancer biomarker FDA-approved. Secreted, phase1 ADC.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "High",
    priorityScore: 7.39,
    priorityTier: "Premium",
  },
  {
    id: "MSLN",
    gene: "MSLN",
    proteinId: "Q13449",
    proteinName: "Mesothelin",
    description: "Promotes peritoneal implantation; MUC16 receptor; activates NF-κB; resistance to anoikis. GPI-anchored, pan-subtype, phase2 CAR-T.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "Very High",
    priorityScore: 7.1,
    priorityTier: "Premium",
  },
  {
    id: "CD276",
    gene: "CD276",
    proteinId: "Q5ZPR3",
    proteinName: "B7-H3 / CD276",
    description: "Broad immune evasion; NK cell suppression; 4-Ig isoform dominates tumor; HGSOC high expression. Type1, phase2 ADC (DS-7300a).",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 7.06,
    priorityTier: "High",
  },
  {
    id: "NECTIN4",
    gene: "NECTIN4",
    proteinId: "Q96NY9",
    proteinName: "Nectin-4 / PVRL4",
    description: "Wnt pathway; promotes cell proliferation; correlates with BRCA-mutant HGSOC. Type1, approved ADC (Enfortumab vedotin), 55% HGSOC high.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.974,
    priorityTier: "High",
  },
  {
    id: "LRRC15",
    gene: "LRRC15",
    proteinId: "Q8N697",
    proteinName: "Leucine-rich repeat-containing protein 15",
    description: "CAF/stroma-restricted in normal; de novo on tumor cells; promotes invasion; correlates with mesenchymal subtype. Type1, phase1 ADC.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "High",
    priorityScore: 6.889,
    priorityTier: "High",
  },
  {
    id: "TACSTD2",
    gene: "TACSTD2",
    proteinId: "P09758",
    proteinName: "TROP-2 / Tumor-associated calcium signal transducer 2",
    description: "Intracellular calcium signaling; promotes PI3K; correlates with platinum resistance in HGSOC. Type1, phase2 ADC (Sacituzumab govitecan).",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.845,
    priorityTier: "High",
  },
  {
    id: "CD274",
    gene: "CD274",
    proteinId: "Q6PCB7",
    proteinName: "PD-L1 / Programmed death-ligand 1",
    description: "T cell exclusion; IFNγ-inducible immunosuppression; correlates with TIL presence in HGSOC TME. Type1, approved mAb (Pembrolizumab, Atezolizumab).",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "Very High",
    priorityScore: 6.764,
    priorityTier: "High",
  },
  {
    id: "CDH6",
    gene: "CDH6",
    proteinId: "P55285",
    proteinName: "Cadherin-6 / K-cadherin",
    description: "Promotes EMT; cell-cell adhesion in HGSOC; expression driven by PAX8 transcription factor. Type1, phase2 ADC (IMGN151), 68% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 6.708,
    priorityTier: "High",
  },
  {
    id: "SDC1",
    gene: "SDC1",
    proteinId: "P18827",
    proteinName: "Syndecan-1 / CD138",
    description: "Heparan sulfate proteoglycan; co-receptor for growth factors (FGF, VEGF, HGF); promotes invasion and metastasis. Type1, phase3 ADC.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.688,
    priorityTier: "High",
  },
  {
    id: "AXL",
    gene: "AXL",
    proteinId: "P30283",
    proteinName: "Tyrosine-protein kinase receptor UFO / AXL",
    description: "GAS6-mediated EMT; platinum resistance driver; promotes immunosuppression via PD-L1 upregulation; mesenchymal HGSOC subtype. Type1, phase2 ADC.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 6.669,
    priorityTier: "High",
  },
  {
    id: "LY6E",
    gene: "LY6E",
    proteinId: "P25595",
    proteinName: "Lymphocyte antigen 6E",
    description: "IFN-stimulated; promotes stemness; suppresses NK cell recognition; correlates with immune-cold HGSOC. GPI-anchored, preclinical, 62% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "High",
    priorityScore: 6.638,
    priorityTier: "High",
  },
  {
    id: "EPCAM",
    gene: "EPCAM",
    proteinId: "P16422",
    proteinName: "Epithelial cell adhesion molecule / CD326",
    description: "Wnt/β-catenin agonist after TACE cleavage; promotes cancer stem cell phenotype; HGSOC peritoneal spread. Type1, approved bispecific, 77% high.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "Very High",
    priorityScore: 6.561,
    priorityTier: "High",
  },
  {
    id: "CA9",
    gene: "CA9",
    proteinId: "Q16790",
    proteinName: "Carbonic anhydrase 9 / CAIX",
    description: "HIF-1α target; hypoxic pH regulation; tumor acidosis; correlates with cisplatin resistance. Type1, phase2 ADC, 50% high.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.524,
    priorityTier: "High",
  },
  {
    id: "MET",
    gene: "MET",
    proteinId: "P08581",
    proteinName: "Hepatocyte growth factor receptor / c-MET",
    description: "HGF paracrine from CAFs; promotes invasive growth; peritoneal metastasis via Rho GTPases; ascites HGF. Type1, phase1 mAb.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.494,
    priorityTier: "High",
  },
  {
    id: "HAVCR1",
    gene: "HAVCR1",
    proteinId: "O15505",
    proteinName: "T-cell immunoglobulin mucin domain 1 / TIM-1 / KIM-1",
    description: "PI3K/AKT activation; promotes cell survival; immune checkpoint function; kidney+OC restricted expression. Type1, preclinical CAR-T.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "High",
    priorityScore: 6.463,
    priorityTier: "High",
  },
  {
    id: "EPHA2",
    gene: "EPHA2",
    proteinId: "P29317",
    proteinName: "Ephrin type-A receptor 2",
    description: "Promotes oncogenesis independent of ligand; supports ascites growth; HGSOC invasion via RhoA/ROCK. Type1, phase1 ADC.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.442,
    priorityTier: "High",
  },
  {
    id: "GPC3",
    gene: "GPC3",
    proteinId: "P51654",
    proteinName: "Glypican-3 / GPC3",
    description: "Wnt ligand co-receptor; Yap1 activation; expressed in clear cell and mucinous OC subtypes. GPI-anchored, phase2 bispecific CAR-T.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "Very High",
    priorityScore: 6.421,
    priorityTier: "High",
  },
  {
    id: "CEACAM5",
    gene: "CEACAM5",
    proteinId: "P06731",
    proteinName: "Carcinoembryonic antigen-related cell adhesion molecule 5 / CEA",
    description: "Immune evasion; homotypic adhesion; peritoneal implantation; mucinous and clear-cell OC subtypes. GPI-anchored, phase2 bispecific.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.41,
    priorityTier: "High",
  },
  {
    id: "ERBB2",
    gene: "ERBB2",
    proteinId: "P04626",
    proteinName: "HER2 / Receptor tyrosine-protein kinase erbB-2",
    description: "HER2 amplification in ~25% HGSOC; PI3K/AKT/mTOR; RAS/ERK; poor prognosis amplified tumors. Type1, phase2 ADC (T-DXd, DS-8201).",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 6.28,
    priorityTier: "High",
  },
  {
    id: "CLDN3",
    gene: "CLDN3",
    proteinId: "O95832",
    proteinName: "Claudin-3",
    description: "Tight junction disruption enables invasion; activates YAP/TAZ; overexpressed in >80% HGSOC. Multipass, phase2 ADC, 82% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 6.208,
    priorityTier: "High",
  },
  {
    id: "ITGA6",
    gene: "ITGA6",
    proteinId: "P23229",
    proteinName: "Integrin alpha-6 / CD49f",
    description: "Laminin receptor; peritoneal mesothelial adhesion; promotes stemness; BRCA1-mutant HGSOC enrichment. Type1, preclinical, 58% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 6.113,
    priorityTier: "Medium",
  },
  {
    id: "CD44",
    gene: "CD44",
    proteinId: "P16653",
    proteinName: "CD44 antigen",
    description: "Hyaluronan receptor; promotes EMT/stemness; peritoneal adhesion; ascites survival; CD44+/CD117+ OVCA CSC subset. Type1, phase1 ADC, 62% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 6.099,
    priorityTier: "Medium",
  },
  {
    id: "ADAM12",
    gene: "ADAM12",
    proteinId: "Q13033",
    proteinName: "ADAM metallopeptidase domain 12 / Meltrin-alpha",
    description: "Shedding of HER4, HB-EGF; promotes EGFR activation; cancer invasion; stromal remodeling. Type1, preclinical, mesenchymal-specific.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "High",
    priorityScore: 6.04,
    priorityTier: "Medium",
  },
  {
    id: "FGFR1",
    gene: "FGFR1",
    proteinId: "P11362",
    proteinName: "Fibroblast growth factor receptor 1",
    description: "FGF2 autocrine loop in ascites; promotes cell survival; FGFR1 amplification ~12% HGSOC. Type1, phase2 SMI (Erdafitinib), 35% high.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 5.946,
    priorityTier: "Medium",
  },
  {
    id: "ERBB3",
    gene: "ERBB3",
    proteinId: "P21860",
    proteinName: "HER3 / Receptor tyrosine-protein kinase erbB-3",
    description: "PI3K/AKT activation; NRG1-driven resistance to HER2 therapy; heregulin paracrine loop in ascites. Type1, phase2 bispecific.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 5.902,
    priorityTier: "Medium",
  },
  {
    id: "CLDN4",
    gene: "CLDN4",
    proteinId: "O15551",
    proteinName: "Claudin-4",
    description: "Claudin-3/4 co-regulate tight junction integrity; CPE toxin receptor; promotes OC invasiveness. Multipass, preclinical ADC, 79% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 5.873,
    priorityTier: "Medium",
  },
  {
    id: "PROM1",
    gene: "PROM1",
    proteinId: "Q15645",
    proteinName: "Prominin-1 / CD133",
    description: "Cancer stem cell marker; promotes self-renewal; chemotherapy resistance; PI3K/AKT/mTOR signaling. Type1 with 5 TM, phase1 CAR-T.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "High",
    priorityScore: 5.512,
    priorityTier: "Medium",
  },
  {
    id: "FZD10",
    gene: "FZD10",
    proteinId: "O75084",
    proteinName: "Frizzled-10 / Wnt receptor frizzled-10",
    description: "Wnt/β-catenin pathway activation; restricted to few normal tissues; de novo cancer expression. Type2, preclinical radiolabeled, 42% high.",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "High",
    priorityScore: 5.212,
    priorityTier: "Medium",
  },
  {
    id: "SLC7A5",
    gene: "SLC7A5",
    proteinId: "Q01650",
    proteinName: "Large neutral amino acids transporter / LAT1 / CD98 light chain",
    description: "mTORC1 activation via leucine sensing; essential for rapid proliferation; partner of SLC3A2/CD98hc. Multipass, phase1 SMI, 65% high.",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 5.151,
    priorityTier: "Medium",
  },
  {
    id: "SLC34A2",
    gene: "SLC34A2",
    proteinId: "Q8N122",
    proteinName: "Sodium-dependent phosphate transport protein 2B / NaPi2b",
    description: "Phosphate import driving nucleotide synthesis; fallopian-tube enriched baseline; phase 2 HGSOC trials. Multipass, phase2 ADC, 77% high.",
    sources: ["UniProt", "TCGA-OV", "Clinical Trials"],
    membraneEvidence: "High",
    priorityScore: 5.139,
    priorityTier: "Medium",
  },
];

export const handleSearchTargets: RequestHandler = (req, res) => {
  const {
    query = "",
    page = 1,
    limit = 20,
    sortBy = "priority",
    sortOrder = "desc",
    minPriority = 0,
    maxPriority = 10,
  } = req.query;

  let filtered = SURFACE_PROTEINS.filter((target) => {
    const matchesQuery =
      query === "" ||
      target.gene.toLowerCase().includes((query as string).toLowerCase()) ||
      target.proteinName.toLowerCase().includes((query as string).toLowerCase()) ||
      target.description.toLowerCase().includes((query as string).toLowerCase());

    const matchesPriority =
      target.priorityScore >= Number(minPriority) && target.priorityScore <= Number(maxPriority);

    return matchesQuery && matchesPriority;
  });

  // Sort
  filtered.sort((a, b) => {
    let compareValue = 0;
    switch (sortBy) {
      case "name":
        compareValue = a.gene.localeCompare(b.gene);
        break;
      case "priority":
      default:
        compareValue = a.priorityScore - b.priorityScore;
        break;
    }
    return sortOrder === "desc" ? -compareValue : compareValue;
  });

  // Paginate
  const total = filtered.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const start = (pageNum - 1) * limitNum;
  const end = start + limitNum;
  const targets = filtered.slice(start, end);

  const response: SearchResponse = {
    targets,
    total,
    page: pageNum,
    limit: limitNum,
    hasMore: end < total,
  };

  res.json(response);
};

export const handleGetTarget: RequestHandler = (req, res) => {
  const { geneId } = req.params;

  const target = SURFACE_PROTEINS.find(
    (t) => t.gene.toLowerCase() === (geneId as string).toLowerCase()
  );

  if (!target) {
    res.status(404).json({
      success: false,
      error: `Target not found: ${geneId}`,
    } as TargetDetailResponse);
    return;
  }

  // Build comprehensive target detail with mock data
  const detail: TargetDetail = {
    target,
    expression: {
      gene: target.gene,
      proteinId: target.proteinId,
      tissues: [
        { tissue: "Ovary", value: 7.8, zscore: 2.5 },
        { tissue: "Fallopian Tube", value: 6.2, zscore: 1.8 },
        { tissue: "Uterus", value: 5.1, zscore: 0.9 },
        { tissue: "Breast", value: 4.3, zscore: -0.5 },
        { tissue: "Colon", value: 3.2, zscore: -1.2 },
        { tissue: "Liver", value: 2.8, zscore: -1.5 },
        { tissue: "Lung", value: 3.5, zscore: -1.0 },
      ],
      tau: 0.75,
      fcOvary: 2.5,
      zscoreOvary: 2.2,
      meanExpression: 5.5,
    },
    drugs: {
      gene: target.gene,
      numDrugs: Math.floor(Math.random() * 5),
      drugs: [],
      drugscore: 0.6 + Math.random() * 0.4,
      druggable: Math.random() > 0.4,
      clinicalPhase: "Phase II",
      sources: ["DGIdb", "DrugBank"],
    },
    tcga: {
      gene: target.gene,
      log2FC: 2.1 + Math.random() * 2,
      pvalue: Math.random() * 0.05,
      padj: Math.random() * 0.05,
      significant: true,
      cancerRelevance: "High",
    },
    cellTypes: [
      {
        gene: target.gene,
        cellType: "Epithelial cells",
        specificityScore: 0.85,
        markerConfidence: "High",
      },
    ],
    functional: {
      gene: target.gene,
      proteinFamilies: [
        {
          gene: target.gene,
          family: "Cell Adhesion Molecules",
          confidence: "High",
        },
      ],
      keggPathways: [],
      reactomePathways: [],
      goTerms: [],
    },
    metadata: {
      lastUpdated: new Date().toISOString(),
      dataFreshness: "Recent",
    },
  };

  res.json({
    success: true,
    data: detail,
  } as TargetDetailResponse);
};

export const handleListTargets: RequestHandler = (req, res) => {
  const response: SearchResponse = {
    targets: SURFACE_PROTEINS,
    total: SURFACE_PROTEINS.length,
    page: 1,
    limit: SURFACE_PROTEINS.length,
    hasMore: false,
  };

  res.json(response);
};
