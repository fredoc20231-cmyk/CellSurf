import { RequestHandler } from "express";
import { SearchResponse, Target, TargetDetailResponse, TargetDetail } from "@shared/api";

// Mock surface proteome database
const SURFACE_PROTEINS: Target[] = [
  {
    id: "CD44",
    gene: "CD44",
    proteinId: "P16653",
    proteinName: "CD44 antigen",
    description: "Cell surface glycoprotein involved in cell adhesion and migration",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "Very High",
    priorityScore: 8.5,
    priorityTier: "High",
  },
  {
    id: "EPCAM",
    gene: "EPCAM",
    proteinId: "P16422",
    proteinName: "Epithelial cell adhesion molecule",
    description: "Cell surface antigen associated with epithelial cells",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "Very High",
    priorityScore: 8.7,
    priorityTier: "Premium",
  },
  {
    id: "MUC16",
    gene: "MUC16",
    proteinId: "Q8WXI7",
    proteinName: "Mucin-16",
    description: "Cell surface glycoprotein associated with ovarian cancer (CA-125)",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "Very High",
    priorityScore: 9.2,
    priorityTier: "Premium",
  },
  {
    id: "FOLR1",
    gene: "FOLR1",
    proteinId: "P15329",
    proteinName: "Folate receptor alpha",
    description: "Folic acid transport protein overexpressed in ovarian cancer",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "Very High",
    priorityScore: 8.9,
    priorityTier: "Premium",
  },
  {
    id: "MSLN",
    gene: "MSLN",
    proteinId: "Q13449",
    proteinName: "Mesothelin",
    description: "Cell surface antigen found in ovarian and mesothelioma tumors",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "High",
    priorityScore: 8.6,
    priorityTier: "High",
  },
  {
    id: "CLDN3",
    gene: "CLDN3",
    proteinId: "O95832",
    proteinName: "Claudin-3",
    description: "Tight junction protein associated with ovarian carcinoma",
    sources: ["UniProt", "HPA"],
    membraneEvidence: "High",
    priorityScore: 8.2,
    priorityTier: "High",
  },
  {
    id: "CLDN4",
    gene: "CLDN4",
    proteinId: "O15551",
    proteinName: "Claudin-4",
    description: "Tight junction protein frequently overexpressed in ovarian cancer",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "High",
    priorityScore: 8.1,
    priorityTier: "High",
  },
  {
    id: "EGFR",
    gene: "EGFR",
    proteinId: "P00533",
    proteinName: "Epidermal growth factor receptor",
    description: "Receptor tyrosine kinase with therapeutic potential",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "Very High",
    priorityScore: 7.8,
    priorityTier: "High",
  },
  {
    id: "ERBB2",
    gene: "ERBB2",
    proteinId: "P04626",
    proteinName: "Receptor tyrosine-protein kinase erbB-2",
    description: "HER2 receptor with clinical significance in breast and ovarian cancer",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "Very High",
    priorityScore: 8.3,
    priorityTier: "High",
  },
  {
    id: "CD47",
    gene: "CD47",
    proteinId: "Q08722",
    proteinName: "Leukocyte surface antigen CD47",
    description: "'Don't eat me' signal on cancer cells; immunotherapy target",
    sources: ["UniProt", "HPA", "Literature"],
    membraneEvidence: "High",
    priorityScore: 7.5,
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
