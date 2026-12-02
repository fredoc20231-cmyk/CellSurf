import { RequestHandler } from "express";
import {
  searchUniProt,
  getUniProtEntry,
  isMembraneBound,
} from "../services/uniprot";
import {
  getExpressionProfile,
  invalidateExpressionCache,
  type ExpressionProfile,
} from "../services/expression";
import { synthesizeProteinInsights } from "../services/gemini";
import { SURFACE_PROTEINS } from "./targets";

/**
 * Refresh public data from UniProt and expression databases
 * Triggered by user clicking "Refresh Public Data" button
 */
export const handleRefreshData: RequestHandler = async (req, res) => {
  try {
    const { genes = [] as string[] } = req.body;
    console.log(`[API] Refreshing data for ${genes.length || "all"} genes`);

    // Invalidate caches
    invalidateExpressionCache();

    if (genes.length === 0) {
      // Refresh all targets
      return res.json({
        success: true,
        message: `Data cache refreshed for ${SURFACE_PROTEINS.length} targets`,
        timestamp: new Date().toISOString(),
        source: "UniProt + GTEx",
      });
    }

    // Refresh specific genes
    const results = [];
    for (const gene of genes) {
      const uniprotResults = await searchUniProt(gene, 1);
      if (uniprotResults.length > 0) {
        results.push({
          gene,
          proteinId: uniprotResults[0].primaryAccession,
          fetched: true,
          timestamp: new Date().toISOString(),
        });
      }
    }

    res.json({
      success: true,
      refreshed: results.length,
      total: genes.length,
      results,
      timestamp: new Date().toISOString(),
      message: `Successfully refreshed ${results.length} targets from UniProt`,
    });
  } catch (error) {
    console.error("[API] Refresh error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to refresh data",
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Get AI synthesis for a protein target
 * Uses Gemini if API key available, otherwise template-based
 */
export const handleGetSynthesis: RequestHandler = async (req, res) => {
  try {
    const { geneId } = req.params;

    // Find target in database
    const target = SURFACE_PROTEINS.find(
      (t) => t.gene.toLowerCase() === (geneId as string).toLowerCase(),
    );

    if (!target) {
      return res.status(404).json({
        success: false,
        error: `Target not found: ${geneId}`,
      });
    }

    // Get expression data
    const expressionData = getExpressionProfile(target.gene, target.proteinId);

    // Generate synthesis
    const synthesis = await synthesizeProteinInsights(
      target.gene,
      target.proteinName,
      target.description,
      target.priorityScore,
      target.membraneEvidence,
      expressionData,
    );

    res.json({
      success: true,
      gene: target.gene,
      synthesis,
      timestamp: new Date().toISOString(),
      source: process.env.GEMINI_API_KEY
        ? "Gemini AI"
        : "Template-based Analysis",
    });
  } catch (error) {
    console.error("[API] Synthesis error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to generate synthesis",
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Get live expression profile for a target
 * Returns tissue-specific expression data
 */
export const handleGetExpressionProfile: RequestHandler = async (req, res) => {
  try {
    const { geneId } = req.params;

    // Find target
    const target = SURFACE_PROTEINS.find(
      (t) => t.gene.toLowerCase() === (geneId as string).toLowerCase(),
    );

    if (!target) {
      return res.status(404).json({
        success: false,
        error: `Target not found: ${geneId}`,
      });
    }

    // Get expression data
    const expressionData = getExpressionProfile(target.gene, target.proteinId);

    res.json({
      success: true,
      data: expressionData,
      timestamp: new Date().toISOString(),
      note: "Expression data updated on refresh",
    });
  } catch (error) {
    console.error("[API] Expression error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch expression profile",
      timestamp: new Date().toISOString(),
    });
  }
};

/**
 * Get live UniProt data for a protein
 */
export const handleGetUniProtData: RequestHandler = async (req, res) => {
  try {
    const { geneId } = req.params;
    if (typeof geneId !== "string" || !geneId.trim()) {
      res
        .status(400)
        .json({ success: false, error: "A gene symbol is required" });
      return;
    }

    // Search UniProt
    const results = await searchUniProt(geneId, 5);

    if (results.length === 0) {
      return res.status(404).json({
        success: false,
        error: `No UniProt entries found for: ${geneId}`,
      });
    }

    res.json({
      success: true,
      query: geneId,
      results: results.map((entry) => ({
        accession: entry.primaryAccession,
        id: entry.uniProtkbId,
        proteinName:
          entry.proteinDescription?.recommendedName?.fullName?.value ||
          "Unknown",
        isMembraneBound: isMembraneBound(entry),
      })),
      total: results.length,
      source: "UniProt REST API",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API] UniProt error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch UniProt data",
      timestamp: new Date().toISOString(),
    });
  }
};
