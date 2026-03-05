/**
 * Shared types for Cell Surface Drug Target Database API
 */

// ============================================================================
// CORE TARGET DATA TYPES
// ============================================================================

export interface Target {
  id: string;
  gene: string;
  proteinId: string;
  proteinName: string;
  description: string;
  sources: string[];
  membraneEvidence: "High" | "Very High" | "Validated" | "Medium" | "Low";
  priorityScore: number; // 0-10
  priorityTier: "Low" | "Medium" | "High" | "Premium";
}

export interface TargetSearchParams {
  query?: string;
  page?: number;
  limit?: number;
  sortBy?: "name" | "priority" | "expression" | "drugs";
  sortOrder?: "asc" | "desc";
  // Filters
  minPriority?: number;
  maxPriority?: number;
  membraneEvidence?: string[];
  proteinFamily?: string[];
  druggable?: boolean;
  cancerRelevance?: "High" | "Medium" | "Low";
  cellType?: string[];
}

// ============================================================================
// EXPRESSION DATA
// ============================================================================

export interface ExpressionValue {
  tissue: string;
  value: number;
  zscore?: number;
}

export interface ExpressionData {
  gene: string;
  proteinId: string;
  tissues: ExpressionValue[];
  tau?: number; // Tissue specificity index
  fcOvary?: number; // Fold change vs other tissues
  zscoreOvary?: number;
  meanExpression?: number;
}

export interface OvaryEnrichedMetrics {
  gene: string;
  tau: number;
  fcOvary: number;
  zscoreOvary: number;
  meanExpression: number;
}

// ============================================================================
// DRUG & DRUGGABILITY DATA
// ============================================================================

export interface Drug {
  name: string;
  targets: string[];
  clinicalPhase: "Preclinical" | "Phase I" | "Phase II" | "Phase III" | "Approved";
  trialCount?: number;
  trialUrl?: string;
}

export interface DrugTargetInfo {
  gene: string;
  numDrugs: number;
  drugs: Drug[];
  drugscore: number; // 0-1
  druggable: boolean;
  clinicalPhase: string;
  sources: string[];
}

// ============================================================================
// CANCER DATA (TCGA)
// ============================================================================

export interface CancerDifferentialExpression {
  gene: string;
  log2FC: number;
  pvalue: number;
  padj: number;
  significant: boolean;
  cancerRelevance: "High" | "Medium" | "Low";
}

// ============================================================================
// CELL TYPE ANNOTATION
// ============================================================================

export interface CellTypeAnnotation {
  gene: string;
  cellType: string;
  specificityScore: number; // 0-1
  markerConfidence: "High" | "Predicted";
}

// ============================================================================
// FUNCTIONAL ANNOTATION
// ============================================================================

export interface ProteinFamilyInfo {
  gene: string;
  family: string;
  confidence: "High" | "Medium" | "Low";
}

export interface PathwayInfo {
  name: string;
  source: "KEGG" | "Reactome" | "GO";
  pvalue: number;
  qvalue: number;
  geneCount: number;
}

export interface FunctionalAnnotation {
  gene: string;
  proteinFamilies: ProteinFamilyInfo[];
  keggPathways: PathwayInfo[];
  reactomePathways: PathwayInfo[];
  goTerms: PathwayInfo[];
}

// ============================================================================
// COMPREHENSIVE TARGET PROFILE
// ============================================================================

export interface TargetDetail {
  target: Target;
  expression: ExpressionData;
  drugs: DrugTargetInfo;
  tcga: CancerDifferentialExpression;
  cellTypes: CellTypeAnnotation[];
  functional: FunctionalAnnotation;
  metadata: {
    lastUpdated: string;
    dataFreshness: "Current" | "Recent" | "Cached" | "Demo";
  };
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface SearchResponse {
  targets: Target[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface TargetDetailResponse {
  success: boolean;
  data?: TargetDetail;
  error?: string;
}

export interface ExpressionResponse {
  success: boolean;
  data?: ExpressionData;
  error?: string;
}

export interface DrugResponse {
  success: boolean;
  data?: DrugTargetInfo;
  error?: string;
}

// ============================================================================
// STATISTICS & METADATA
// ============================================================================

export interface DatabaseStats {
  totalTargets: number;
  totalDrugs: number;
  targetsDruggable: number;
  avgPriorityScore: number;
  lastUpdate: string;
  dataFreshness: Record<string, string>;
}

export interface StatsResponse {
  success: boolean;
  data?: DatabaseStats;
  error?: string;
}
