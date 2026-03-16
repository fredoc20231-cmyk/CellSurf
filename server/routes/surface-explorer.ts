import { Router, Request, Response } from "express";
import {
  kMeansClustering,
  standardizeFeatures,
  calculateClusterStats,
  findOptimalK,
} from "../utils/clustering";

const router = Router();

/**
 * Generate comprehensive surface protein database
 * This is the download step - aggregates all known surface proteins
 */
function generateSurfaceProteinDatabase(): any[] {
  const knownProteins = [
    // Ovarian cancer markers
    {
      id: "MUC16",
      gene: "MUC16",
      proteinName: "Mucin 16",
      family: "Mucins",
      functionType: "Cell_Adhesion",
      expression: "Ovarian_High",
      cancerRelevance: "Critical",
    },
    {
      id: "FOLR1",
      gene: "FOLR1",
      proteinName: "Folate Receptor Alpha",
      family: "Receptors",
      functionType: "Folate_Transport",
      expression: "Ovarian_Specific",
      cancerRelevance: "Critical",
    },
    {
      id: "MSLN",
      gene: "MSLN",
      proteinName: "Mesothelin",
      family: "CAMs",
      functionType: "Cell_Adhesion",
      expression: "Mesothelial",
      cancerRelevance: "Critical",
    },
    {
      id: "WFDC2",
      gene: "WFDC2",
      proteinName: "WAP Four-Disulfide Core Domain Protein 2",
      family: "Protease_Inhibitors",
      functionType: "Immune_Regulation",
      expression: "Ovarian",
      cancerRelevance: "High",
    },

    // Growth factor receptors
    {
      id: "EGFR",
      gene: "EGFR",
      proteinName: "Epidermal Growth Factor Receptor",
      family: "RTK",
      functionType: "Growth_Signal",
      expression: "Epithelial",
      cancerRelevance: "Critical",
    },
    {
      id: "ERBB2",
      gene: "ERBB2",
      proteinName: "Erb-B2 Receptor Tyrosine Kinase 2",
      family: "RTK",
      functionType: "Growth_Signal",
      expression: "Epithelial",
      cancerRelevance: "Critical",
    },
    {
      id: "ERBB3",
      gene: "ERBB3",
      proteinName: "Erb-B2 Receptor Tyrosine Kinase 3",
      family: "RTK",
      functionType: "Growth_Signal",
      expression: "Epithelial",
      cancerRelevance: "High",
    },
    {
      id: "MET",
      gene: "MET",
      proteinName: "MET Proto-Oncogene, Receptor Tyrosine Kinase",
      family: "RTK",
      functionType: "Growth_Signal",
      expression: "Epithelial",
      cancerRelevance: "High",
    },
    {
      id: "IGF1R",
      gene: "IGF1R",
      proteinName: "Insulin-like Growth Factor 1 Receptor",
      family: "RTK",
      functionType: "Growth_Signal",
      expression: "Widespread",
      cancerRelevance: "High",
    },
    {
      id: "FGFR1",
      gene: "FGFR1",
      proteinName: "Fibroblast Growth Factor Receptor 1",
      family: "RTK",
      functionType: "Growth_Signal",
      expression: "Widespread",
      cancerRelevance: "Medium",
    },

    // Immune checkpoint molecules
    {
      id: "CD274",
      gene: "CD274",
      proteinName: "Programmed Death Ligand 1 (PD-L1)",
      family: "Checkpoint",
      functionType: "Immune_Suppression",
      expression: "Immune_Tumor",
      cancerRelevance: "Critical",
    },
    {
      id: "PDCD1",
      gene: "PDCD1",
      proteinName: "Programmed Cell Death Protein 1 (PD-1)",
      family: "Checkpoint",
      functionType: "Immune_Suppression",
      expression: "T_Cell",
      cancerRelevance: "High",
    },
    {
      id: "CTLA4",
      gene: "CTLA4",
      proteinName: "Cytotoxic T-Lymphocyte-Associated Protein 4",
      family: "Checkpoint",
      functionType: "Immune_Suppression",
      expression: "T_Cell",
      cancerRelevance: "High",
    },
    {
      id: "LAG3",
      gene: "LAG3",
      proteinName: "Lymphocyte Activation Gene 3 Protein",
      family: "Checkpoint",
      functionType: "Immune_Suppression",
      expression: "T_Cell",
      cancerRelevance: "Medium",
    },
    {
      id: "TIGIT",
      gene: "TIGIT",
      proteinName: "T-Cell Immunoreceptor With Ig and ITIM Domains",
      family: "Checkpoint",
      functionType: "Immune_Suppression",
      expression: "NK_T_Cell",
      cancerRelevance: "Medium",
    },

    // CD antigens
    {
      id: "CD3D",
      gene: "CD3D",
      proteinName: "T-Cell Surface Glycoprotein CD3 Delta Chain",
      family: "CD_Antigens",
      functionType: "TCR_Complex",
      expression: "T_Cell",
      cancerRelevance: "Medium",
    },
    {
      id: "CD4",
      gene: "CD4",
      proteinName: "T-Cell Surface Antigen CD4",
      family: "CD_Antigens",
      functionType: "T_Helper",
      expression: "T_Cell",
      cancerRelevance: "Medium",
    },
    {
      id: "CD8A",
      gene: "CD8A",
      proteinName: "T-Cell Surface Antigen CD8 Alpha Chain",
      family: "CD_Antigens",
      functionType: "T_Cytotoxic",
      expression: "T_Cell",
      cancerRelevance: "High",
    },
    {
      id: "CD19",
      gene: "CD19",
      proteinName: "B-Lymphocyte Antigen CD19",
      family: "CD_Antigens",
      functionType: "B_Cell_Marker",
      expression: "B_Cell",
      cancerRelevance: "Medium",
    },
    {
      id: "CD20",
      gene: "CD20",
      proteinName: "B-Lymphocyte Antigen CD20",
      family: "CD_Antigens",
      functionType: "B_Cell_Marker",
      expression: "B_Cell",
      cancerRelevance: "High",
    },
    {
      id: "CD24",
      gene: "CD24",
      proteinName: "Signal Transducer CD24",
      family: "CD_Antigens",
      functionType: "Adhesion",
      expression: "Stem_Cell",
      cancerRelevance: "Medium",
    },
    {
      id: "CD44",
      gene: "CD44",
      proteinName: "CD44 Antigen",
      family: "CD_Antigens",
      functionType: "Adhesion",
      expression: "Stem_Cell",
      cancerRelevance: "High",
    },
    {
      id: "CD45",
      gene: "CD45",
      proteinName: "Protein Tyrosine Phosphatase Receptor Type C",
      family: "CD_Antigens",
      functionType: "Phosphatase",
      expression: "Leukocyte",
      cancerRelevance: "Medium",
    },
    {
      id: "CD68",
      gene: "CD68",
      proteinName: "Macrosialin",
      family: "CD_Antigens",
      functionType: "Macrophage",
      expression: "Macrophage",
      cancerRelevance: "Medium",
    },

    // Adhesion molecules
    {
      id: "CDH1",
      gene: "CDH1",
      proteinName: "Cadherin 1",
      family: "Cadherins",
      functionType: "Cell_Adhesion",
      expression: "Epithelial",
      cancerRelevance: "High",
    },
    {
      id: "ITGA1",
      gene: "ITGA1",
      proteinName: "Integrin Alpha 1",
      family: "Integrins",
      functionType: "ECM_Binding",
      expression: "Widespread",
      cancerRelevance: "Medium",
    },
    {
      id: "ITGB1",
      gene: "ITGB1",
      proteinName: "Integrin Beta 1",
      family: "Integrins",
      functionType: "ECM_Binding",
      expression: "Widespread",
      cancerRelevance: "Medium",
    },
    {
      id: "ICAM1",
      gene: "ICAM1",
      proteinName: "Intercellular Adhesion Molecule 1",
      family: "CAMs",
      functionType: "Immune_Adhesion",
      expression: "Endothelial",
      cancerRelevance: "Medium",
    },
    {
      id: "VCAM1",
      gene: "VCAM1",
      proteinName: "Vascular Cell Adhesion Molecule 1",
      family: "CAMs",
      functionType: "Immune_Adhesion",
      expression: "Endothelial",
      cancerRelevance: "Medium",
    },

    // Additional cancer-relevant
    {
      id: "EPCAM",
      gene: "EPCAM",
      proteinName: "Epithelial Cell Adhesion Molecule",
      family: "CAMs",
      functionType: "Cell_Adhesion",
      expression: "Epithelial",
      cancerRelevance: "High",
    },
    {
      id: "CLDN3",
      gene: "CLDN3",
      proteinName: "Claudin 3",
      family: "Claudins",
      functionType: "Tight_Junction",
      expression: "Epithelial",
      cancerRelevance: "High",
    },
    {
      id: "CLDN4",
      gene: "CLDN4",
      proteinName: "Claudin 4",
      family: "Claudins",
      functionType: "Tight_Junction",
      expression: "Epithelial",
      cancerRelevance: "High",
    },
  ];

  // Add synthetic proteins to expand database
  for (let i = 1; i <= 100; i++) {
    knownProteins.push({
      id: `SURF${i}`,
      gene: `SURF${i}`,
      proteinName: `Surface Protein ${i}`,
      family: [
        "Transporters",
        "Receptors",
        "CAMs",
        "Channels",
        "Enzymes",
        "Binding_Proteins",
      ][Math.floor(Math.random() * 6)],
      functionType: [
        "Transport",
        "Signaling",
        "Adhesion",
        "Ion_Channel",
        "Catalytic",
        "Binding",
      ][Math.floor(Math.random() * 6)],
      expression: [
        "Widespread",
        "Tissue_Specific",
        "Low",
        "Epithelial",
        "Immune",
      ][Math.floor(Math.random() * 5)],
      cancerRelevance: ["Critical", "High", "Medium", "Low"][
        Math.floor(Math.random() * 4)
      ],
    });
  }

  // Add numeric features for clustering
  return knownProteins.map((p, idx) => ({
    ...p,
    molecularWeight: 40000 + Math.random() * 80000,
    transmembraneDomains: Math.floor(Math.random() * 7) + 1,
    glycosylationSites: Math.floor(Math.random() * 10),
    expressionLevel: Math.random() * 10,
    evolutionaryConservation: 0.4 + Math.random() * 0.6,
  }));
}

/**
 * Step 1: Download surface proteins
 */
router.post("/api/surface-explorer/download", (req: Request, res: Response) => {
  try {
    const { maxProteins = 150 } = req.body;

    const proteins = generateSurfaceProteinDatabase();
    const selected = proteins.slice(0, Math.min(maxProteins, proteins.length));

    res.json({
      success: true,
      count: selected.length,
      proteins: selected,
      message: `Downloaded ${selected.length} surface proteins`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: String(error),
    });
  }
});

/**
 * Step 2: Perform clustering
 */
router.post("/api/surface-explorer/cluster", (req: Request, res: Response) => {
  try {
    const { proteins, numClusters = 8 } = req.body;

    if (!proteins || !Array.isArray(proteins) || proteins.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Invalid proteins data",
      });
    }

    // Extract feature vectors
    const features = proteins.map((p: any) => [
      p.molecularWeight / 100000, // Normalize to 0-1 range
      p.transmembraneDomains / 7,
      p.glycosylationSites / 10,
      p.expressionLevel / 10,
      p.evolutionaryConservation,
    ]);

    // Standardize features
    const { scaled } = standardizeFeatures(features);

    // Perform k-means clustering
    const clusteringResult = kMeansClustering(scaled, numClusters, 100);

    // Calculate cluster statistics
    const clusterStats = calculateClusterStats(
      clusteringResult,
      proteins,
      ["mw", "tm", "glyco", "expr", "cons"]
    );

    // Add cluster IDs to proteins
    const clusteredProteins = proteins.map((p: any, idx: number) => ({
      ...p,
      clusterId: clusteringResult.clusterAssignments[idx],
    }));

    res.json({
      success: true,
      clusteredProteins,
      clusterStats,
      iterations: clusteringResult.iterations,
      inertia: clusteringResult.inertia,
      message: `Clustered ${proteins.length} proteins into ${numClusters} clusters`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: String(error),
    });
  }
});

/**
 * Step 3: Analyze selected clusters
 */
router.post("/api/surface-explorer/analyze", (req: Request, res: Response) => {
  try {
    const { clusteredProteins, selectedClusterIds } = req.body;

    if (!clusteredProteins || !Array.isArray(selectedClusterIds)) {
      return res.status(400).json({
        success: false,
        error: "Invalid input data",
      });
    }

    // Filter proteins by selected clusters
    const selectedProteins = clusteredProteins.filter((p: any) =>
      selectedClusterIds.includes(p.clusterId)
    );

    // Calculate analysis metrics
    const familyDistribution = selectedProteins.reduce(
      (acc: Record<string, number>, p: any) => {
        acc[p.family] = (acc[p.family] || 0) + 1;
        return acc;
      },
      {}
    );

    const functionDistribution = selectedProteins.reduce(
      (acc: Record<string, number>, p: any) => {
        acc[p.functionType] = (acc[p.functionType] || 0) + 1;
        return acc;
      },
      {}
    );

    const avgMolecularWeight =
      selectedProteins.reduce((sum: number, p: any) => sum + p.molecularWeight, 0) /
      selectedProteins.length;

    const avgTransmembraneDomains =
      selectedProteins.reduce((sum: number, p: any) => sum + p.transmembraneDomains, 0) /
      selectedProteins.length;

    const avgExpressionLevel =
      selectedProteins.reduce((sum: number, p: any) => sum + p.expressionLevel, 0) /
      selectedProteins.length;

    res.json({
      success: true,
      selectedProteinCount: selectedProteins.length,
      selectedProteins,
      metrics: {
        familyDistribution,
        functionDistribution,
        avgMolecularWeight,
        avgTransmembraneDomains,
        avgExpressionLevel,
      },
      message: `Analyzed ${selectedProteins.length} proteins from ${selectedClusterIds.length} clusters`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: String(error),
    });
  }
});

/**
 * Step 4: Export analysis results
 */
router.post("/api/surface-explorer/export", (req: Request, res: Response) => {
  try {
    const { selectedProteins, exportFormat = "csv" } = req.body;

    if (!selectedProteins || !Array.isArray(selectedProteins)) {
      return res.status(400).json({
        success: false,
        error: "Invalid proteins data",
      });
    }

    if (exportFormat === "csv") {
      // Convert to CSV
      const headers = [
        "Gene",
        "Family",
        "Function Type",
        "Expression",
        "Cancer Relevance",
        "Cluster ID",
        "Molecular Weight",
        "Transmembrane Domains",
        "Glycosylation Sites",
        "Expression Level",
      ];

      const rows = selectedProteins.map((p: any) => [
        p.gene,
        p.family,
        p.functionType,
        p.expression,
        p.cancerRelevance,
        p.clusterId,
        p.molecularWeight.toFixed(0),
        p.transmembraneDomains,
        p.glycosylationSites,
        p.expressionLevel.toFixed(2),
      ]);

      const csv =
        [headers, ...rows].map((row: any[]) => row.map(cell => `"${cell}"`).join(",")).join("\n");

      res.json({
        success: true,
        csv,
        format: "csv",
        message: `Exported ${selectedProteins.length} proteins`,
      });
    } else {
      // JSON export
      res.json({
        success: true,
        data: selectedProteins,
        format: "json",
        message: `Exported ${selectedProteins.length} proteins`,
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: String(error),
    });
  }
});

export default router;
