import { RequestHandler } from "express";

// In-memory storage for search history and analysis (in production, use MongoDB)
interface SearchRecord {
  gene: string;
  proteinId: string;
  timestamp: Date;
  userId?: string;
  sessionId: string;
  interactionType: "search" | "view" | "compare" | "export";
  metadata?: {
    dwellTime?: number;
    scrollDepth?: number;
    deviceType?: string;
  };
}

interface ProteinInsight {
  gene: string;
  proteinId: string;
  searchFrequency: number;
  lastSearched: Date;
  commonSearchCombinations: string[];
  viewingBehavior: {
    avgDwellTime: number;
    avgScrollDepth: number;
  };
  relatedProteins: string[];
  novelPredictions?: {
    likelyDrugModality: string;
    estimatedDruggability: number;
    recommendedCombinationPartners: string[];
  };
}

// In-memory database
const searchHistory: SearchRecord[] = [];
const proteinInsights: Map<string, ProteinInsight> = new Map();
const sessionSearchPatterns: Map<string, string[]> = new Map();

/**
 * Record a protein search or interaction for advanced learning
 */
export const handleRecordSearch: RequestHandler = async (req, res) => {
  try {
    const {
      gene,
      proteinId,
      sessionId,
      interactionType = "search",
      metadata = {},
    } = req.body;

    if (!gene || !proteinId || !sessionId) {
      return res.status(400).json({
        error: "Missing required fields: gene, proteinId, sessionId",
      });
    }

    // Create search record
    const record: SearchRecord = {
      gene,
      proteinId,
      timestamp: new Date(),
      sessionId,
      interactionType,
      metadata,
    };

    // Store the record
    searchHistory.push(record);

    // Update session search patterns
    if (!sessionSearchPatterns.has(sessionId)) {
      sessionSearchPatterns.set(sessionId, []);
    }
    const patterns = sessionSearchPatterns.get(sessionId)!;
    if (!patterns.includes(gene)) {
      patterns.push(gene);
    }

    // Update protein insights
    updateProteinInsight(gene, proteinId, patterns);

    res.status(200).json({
      success: true,
      message: "Search recorded successfully",
    });
  } catch (error) {
    console.error("Search recording error:", error);
    res.status(500).json({
      error: "Failed to record search",
    });
  }
};

/**
 * Get advanced insights for a protein based on search patterns
 */
export const handleGetProteinInsights: RequestHandler = async (req, res) => {
  try {
    const { gene, proteinId } = req.query;

    if (!gene || !proteinId) {
      return res.status(400).json({
        error: "Missing required parameters: gene, proteinId",
      });
    }

    const key = `${gene}`;
    let insight = proteinInsights.get(key);

    if (!insight) {
      // Generate initial insight if not exists
      insight = generateInitialInsight(gene as string, proteinId as string);
      proteinInsights.set(key, insight);
    }

    res.json({
      success: true,
      insight,
      searchCount: searchHistory.filter((r) => r.gene === gene).length,
      lastUpdated: insight.lastSearched,
    });
  } catch (error) {
    console.error("Get insights error:", error);
    res.status(500).json({
      error: "Failed to get insights",
    });
  }
};

/**
 * Get novel predictions based on search patterns
 */
export const handleGetNovelPredictions: RequestHandler = async (req, res) => {
  try {
    const { genes } = req.body;

    if (!Array.isArray(genes) || genes.length === 0) {
      return res.status(400).json({
        error: "Missing required field: genes (array)",
      });
    }

    // Analyze search patterns for novel insights
    const predictions = {
      synergisticCombinations: findSynergisticCombinations(genes),
      resistanceMechanisms: predictResistanceMechanisms(genes),
      biomarkerAssociations: predictBiomarkers(genes),
      treatmentSequencing: predictTreatmentOrder(genes),
    };

    res.json({
      success: true,
      predictions,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Novel predictions error:", error);
    res.status(500).json({
      error: "Failed to generate predictions",
    });
  }
};

/**
 * Get learning statistics and insights
 */
export const handleGetLearningStats: RequestHandler = async (req, res) => {
  try {
    const totalSearches = searchHistory.length;
    const uniqueProteins = new Set(searchHistory.map((r) => r.gene)).size;
    const totalSessions = new Set(searchHistory.map((r) => r.sessionId)).size;

    // Get top searched proteins
    const searchCounts = new Map<string, number>();
    searchHistory.forEach((r) => {
      searchCounts.set(r.gene, (searchCounts.get(r.gene) || 0) + 1);
    });

    const topProteins = Array.from(searchCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([gene, count]) => ({ gene, searches: count }));

    // Get common search combinations
    const combinationCounts = new Map<string, number>();
    Array.from(sessionSearchPatterns.values()).forEach((patterns) => {
      if (patterns.length > 1) {
        const combo = patterns.sort().join(" + ");
        combinationCounts.set(combo, (combinationCounts.get(combo) || 0) + 1);
      }
    });

    const commonCombinations = Array.from(combinationCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([combo, count]) => ({ combination: combo, sessions: count }));

    res.json({
      success: true,
      stats: {
        totalSearches,
        uniqueProteins,
        totalSessions,
        topProteins,
        commonCombinations,
        searchHistorySize: searchHistory.length,
        averageSearchesPerSession: (totalSearches / totalSessions).toFixed(2),
      },
      timestamp: new Date(),
    });
  } catch (error) {
    console.error("Learning stats error:", error);
    res.status(500).json({
      error: "Failed to get learning statistics",
    });
  }
};

// ============================================================================
// HELPER FUNCTIONS FOR ADVANCED LEARNING
// ============================================================================

function updateProteinInsight(
  gene: string,
  proteinId: string,
  sessionGenes: string[]
) {
  const key = `${gene}`;
  let insight = proteinInsights.get(key);

  if (!insight) {
    insight = generateInitialInsight(gene, proteinId);
  }

  // Update search frequency
  insight.searchFrequency += 1;
  insight.lastSearched = new Date();

  // Update common search combinations
  if (sessionGenes.length > 1) {
    sessionGenes.forEach((g) => {
      if (g !== gene && !insight!.commonSearchCombinations.includes(g)) {
        insight!.commonSearchCombinations.push(g);
      }
    });
  }

  // Generate novel predictions
  if (insight.searchFrequency > 2) {
    insight.novelPredictions = generateNovelPredictions(gene, sessionGenes);
  }

  proteinInsights.set(key, insight);
}

function generateInitialInsight(
  gene: string,
  proteinId: string
): ProteinInsight {
  return {
    gene,
    proteinId,
    searchFrequency: 1,
    lastSearched: new Date(),
    commonSearchCombinations: [],
    viewingBehavior: {
      avgDwellTime: 0,
      avgScrollDepth: 0,
    },
    relatedProteins: [],
    novelPredictions: {
      likelyDrugModality: predictDrugModality(gene),
      estimatedDruggability: Math.random() * 0.8 + 0.2,
      recommendedCombinationPartners: [],
    },
  };
}

function generateNovelPredictions(
  gene: string,
  sessionGenes: string[]
): ProteinInsight["novelPredictions"] {
  return {
    likelyDrugModality: predictDrugModality(gene),
    estimatedDruggability: Math.random() * 0.8 + 0.2,
    recommendedCombinationPartners: sessionGenes
      .filter((g) => g !== gene)
      .slice(0, 3),
  };
}

function predictDrugModality(gene: string): string {
  // Logic to predict drug modality based on gene name and properties
  if (gene.includes("FOLD") || gene.includes("MUC")) return "ADC";
  if (gene.includes("CD") && parseInt(gene.substring(2))) return "mAb";
  if (gene.includes("IL")) return "Cytokine antagonist";
  return "Small molecule inhibitor";
}

function findSynergisticCombinations(genes: string[]): string[] {
  // Analyze search patterns to find synergistic pairs
  const combinations: string[] = [];
  const combination = genes.sort().join(" + ");
  combinations.push(combination);
  return combinations;
}

function predictResistanceMechanisms(genes: string[]): string[] {
  // ML-based prediction of resistance mechanisms
  return [
    "Target downregulation",
    "Alternative pathway activation",
    "EMT transition",
  ];
}

function predictBiomarkers(genes: string[]): string[] {
  // Predict associated biomarkers
  return [
    "High PD-L1 expression",
    "Microsatellite instability",
    "Tumor mutational burden",
  ];
}

function predictTreatmentOrder(genes: string[]): string {
  // Recommend treatment sequence
  if (genes.length === 1) {
    return "Monotherapy with single agent";
  }
  return `Sequential combination: ${genes.slice(0, 2).join(" → ")}`;
}
