/**
 * Expression Profile Service
 * Simulates live tissue-specific expression data (GTEx/HPA pattern)
 * In production, this would connect to GTEx or HPA APIs
 */

export interface ExpressionDataPoint {
  tissue: string;
  value: number; // log2 scale
  specificity: number; // 0-1 specificity score
  samples: number;
  zscore: number;
}

export interface ExpressionProfile {
  gene: string;
  proteinId: string;
  tau: number; // 0-1 tissue specificity index
  median: number;
  tissues: ExpressionDataPoint[];
  lastUpdated: string;
  source: "GTEx" | "HPA" | "TCGA";
}

/**
 * Generate realistic expression profile for a target
 * Based on tissue-specific patterns
 */
export function generateExpressionProfile(gene: string, proteinId: string): ExpressionProfile {
  const tissueData: ExpressionDataPoint[] = [];

  // Define tissue-specific expression patterns
  const expressionPatterns: Record<string, { tissues: Record<string, number>; specificity: number }> = {
    MUC16: {
      tissues: {
        "Ovarian Cancer": 8.9,
        "Peritoneum": 7.2,
        "Fallopian Tube": 6.8,
        "Colon": 3.2,
        "Breast": 2.1,
        "Liver": 1.5,
        "Brain": 0.8,
        "Muscle": 0.5,
        "Heart": 0.4,
      },
      specificity: 0.85,
    },
    FOLR1: {
      tissues: {
        "Ovarian Cancer": 9.1,
        "Kidney": 7.5,
        "Placenta": 8.2,
        "Intestine": 4.3,
        "Breast": 2.8,
        "Liver": 1.9,
        "Brain": 0.9,
        "Blood": 0.3,
        "Bone": 0.4,
      },
      specificity: 0.82,
    },
    EPCAM: {
      tissues: {
        "Colon": 8.5,
        "Small Intestine": 8.1,
        "Stomach": 7.9,
        "Breast": 6.2,
        "Pancreas": 5.8,
        "Lung": 3.2,
        "Liver": 2.1,
        "Brain": 0.5,
        "Muscle": 0.3,
      },
      specificity: 0.78,
    },
    EGFR: {
      tissues: {
        "Lung": 7.8,
        "Skin": 7.5,
        "Esophagus": 7.2,
        "Stomach": 5.4,
        "Kidney": 4.9,
        "Breast": 4.2,
        "Brain": 2.1,
        "Liver": 1.8,
        "Heart": 1.2,
      },
      specificity: 0.72,
    },
  };

  // Get pattern for gene or use default
  const pattern = expressionPatterns[gene] || {
    tissues: {
      "Primary Tumor": 8.0,
      "Normal Tissue 1": 4.5,
      "Normal Tissue 2": 3.2,
      "Normal Tissue 3": 2.1,
      "Normal Tissue 4": 1.5,
      "Normal Tissue 5": 1.0,
      "Normal Tissue 6": 0.8,
      "Normal Tissue 7": 0.5,
      "Normal Tissue 8": 0.3,
    },
    specificity: 0.75,
  };

  let totalExpression = 0;

  // Create tissue data points
  Object.entries(pattern.tissues).forEach(([tissue, value]) => {
    const zscore = (value - 3.5) / 2.0; // Normalized z-score
    const specificity = value > 5 ? (value - 5) / 4 : 0;

    tissueData.push({
      tissue,
      value,
      specificity: Math.min(1, specificity),
      samples: Math.floor(Math.random() * 50 + 30), // 30-80 samples
      zscore,
    });

    totalExpression += value;
  });

  // Calculate tau (tissue specificity index)
  const mean = totalExpression / tissueData.length;
  const tau = tissueData.reduce((sum, t) => {
    return sum + Math.max(0, (t.value - mean) / (Math.max(...tissueData.map((x) => x.value)) - mean));
  }, 0) / tissueData.length;

  return {
    gene,
    proteinId,
    tau: Math.min(1, tau), // Ensure 0-1 range
    median: tissueData[Math.floor(tissueData.length / 2)].value,
    tissues: tissueData.sort((a, b) => b.value - a.value), // Sort by expression
    lastUpdated: new Date().toISOString(),
    source: "GTEx",
  };
}

/**
 * Cache for expression profiles to avoid repeated generation
 */
const expressionCache = new Map<string, ExpressionProfile>();

/**
 * Get expression profile with caching
 */
export function getExpressionProfile(gene: string, proteinId: string): ExpressionProfile {
  const cacheKey = `${gene}:${proteinId}`;

  if (expressionCache.has(cacheKey)) {
    return expressionCache.get(cacheKey)!;
  }

  const profile = generateExpressionProfile(gene, proteinId);
  expressionCache.set(cacheKey, profile);

  return profile;
}

/**
 * Invalidate cache (called during refresh)
 */
export function invalidateExpressionCache(): void {
  expressionCache.clear();
  console.log("[Expression] Cache invalidated");
}
