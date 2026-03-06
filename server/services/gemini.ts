/**
 * Gemini AI Integration Service
 * Synthesizes scientific insights from real protein data using Google's Gemini API
 */

interface SynthesisResponse {
  summary: string;
  drugTargetPotential: "High" | "Medium" | "Low";
  clinicalRelevance: string[];
  recommendations: string[];
  warnings: string[];
}

/**
 * Generate AI synthesis using Gemini
 * Falls back to template-based synthesis if API key not available
 */
export async function synthesizeProteinInsights(
  gene: string,
  proteinName: string,
  description: string,
  priorityScore: number,
  membraneEvidence: string,
  expressionData?: any
): Promise<SynthesisResponse> {
  const apiKey = process.env.GEMINI_API_KEY;

  // If API key is available, use Gemini
  if (apiKey) {
    return synthesizeWithGemini(gene, proteinName, description, priorityScore, membraneEvidence, expressionData, apiKey);
  }

  // Fallback to template-based synthesis
  return synthesizeWithTemplates(gene, proteinName, description, priorityScore, membraneEvidence);
}

/**
 * Use Gemini API for real AI synthesis
 */
async function synthesizeWithGemini(
  gene: string,
  proteinName: string,
  description: string,
  priorityScore: number,
  membraneEvidence: string,
  expressionData: any,
  apiKey: string
): Promise<SynthesisResponse> {
  try {
    const prompt = `
    Analyze this cell surface protein as a drug target:
    
    Gene: ${gene}
    Protein: ${proteinName}
    Description: ${description}
    Priority Score: ${priorityScore}/10
    Membrane Evidence: ${membraneEvidence}
    ${expressionData ? `Expression Profile: ${JSON.stringify(expressionData.tissues?.slice(0, 3))}` : ""}
    
    Provide a JSON response with:
    1. summary: 1-2 sentence clinical assessment
    2. drugTargetPotential: High/Medium/Low based on data
    3. clinicalRelevance: array of 2-3 clinical applications
    4. recommendations: array of 2-3 research recommendations
    5. warnings: array of any cautions or limitations
    
    Be scientifically accurate and concise.
    `;

    const response = await fetch("https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 500,
        },
      }),
    });

    if (!response.ok) {
      console.error(`[Gemini] API Error: ${response.status}`);
      return synthesizeWithTemplates(gene, proteinName, description, priorityScore, membraneEvidence);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!content) {
      return synthesizeWithTemplates(gene, proteinName, description, priorityScore, membraneEvidence);
    }

    // Parse the response (it should contain JSON)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return synthesizeWithTemplates(gene, proteinName, description, priorityScore, membraneEvidence);
  } catch (error) {
    console.error("[Gemini] Synthesis error:", error);
    return synthesizeWithTemplates(gene, proteinName, description, priorityScore, membraneEvidence);
  }
}

/**
 * Template-based synthesis (fallback when Gemini not available)
 */
function synthesizeWithTemplates(
  gene: string,
  proteinName: string,
  description: string,
  priorityScore: number,
  membraneEvidence: string
): SynthesisResponse {
  const isPremium = priorityScore >= 8.5;
  const isHighPriority = priorityScore >= 7.5;
  const hasStrongEvidence = membraneEvidence === "Very High" || membraneEvidence === "High";

  let summary = "";
  let drugTargetPotential: "High" | "Medium" | "Low" = "Medium";
  const clinicalRelevance: string[] = [];
  const recommendations: string[] = [];
  const warnings: string[] = [];

  // Generate dynamic summary based on data
  if (isPremium && hasStrongEvidence) {
    summary = `${gene} (${proteinName}) is a highly promising drug target with ${membraneEvidence.toLowerCase()} membrane evidence and strong clinical relevance. Priority score of ${priorityScore} indicates excellent therapeutic potential.`;
    drugTargetPotential = "High";
  } else if (isHighPriority) {
    summary = `${gene} shows strong therapeutic potential as a cell surface drug target. With ${membraneEvidence.toLowerCase()} membrane localization evidence, this protein warrants further investigation for drug development.`;
    drugTargetPotential = "High";
  } else {
    summary = `${gene} is a moderate candidate for therapeutic targeting. Additional validation studies would strengthen the case for drug development against this cell surface protein.`;
    drugTargetPotential = "Medium";
  }

  // Clinical relevance
  if (description.toLowerCase().includes("cancer")) {
    clinicalRelevance.push("Oncology - Multiple cancer types");
  }
  if (description.toLowerCase().includes("ovarian")) {
    clinicalRelevance.push("Ovarian cancer immunotherapy");
  }
  if (description.toLowerCase().includes("antibody")) {
    clinicalRelevance.push("Monoclonal antibody development");
  }
  if (!clinicalRelevance.length) {
    clinicalRelevance.push("Cell surface targeted therapy");
    clinicalRelevance.push("Biomarker development");
  }

  // Recommendations
  if (isPremium) {
    recommendations.push("Prioritize for antibody-drug conjugate (ADC) development");
    recommendations.push("Consider CAR-T cell engineering approaches");
  } else {
    recommendations.push("Conduct functional validation studies");
    recommendations.push("Evaluate tissue specificity using patient samples");
  }
  recommendations.push("Perform structural analysis for optimal antibody binding sites");

  // Warnings
  if (!hasStrongEvidence) {
    warnings.push("Membrane localization evidence should be validated experimentally");
  }
  if (priorityScore < 7) {
    warnings.push("Lower priority score suggests additional research needed");
  }
  warnings.push("Cross-reactivity with normal tissues should be assessed");

  return {
    summary,
    drugTargetPotential,
    clinicalRelevance,
    recommendations,
    warnings: warnings.length ? warnings : ["None identified based on current data"],
  };
}
