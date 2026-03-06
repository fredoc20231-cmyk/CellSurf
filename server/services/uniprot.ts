/**
 * UniProt REST API Integration Service
 * Fetches real-time protein data from https://rest.uniprot.org/uniprotkb
 */

interface UniProtEntry {
  primaryAccession: string;
  uniProtkbId: string;
  proteinDescription?: {
    submissionNames?: Array<{ fullName?: { value: string } }>;
    recommendedName?: { fullName: { value: string } };
  };
  genes?: Array<{ geneName?: { value: string } }>;
  comments?: Array<{
    commentType: string;
    locations?: Array<{ location?: { value: string } }>;
  }>;
  keywords?: Array<{ id: string; name: string }>;
}

interface UniProtResponse {
  results: UniProtEntry[];
  facets?: Array<any>;
}

/**
 * Search UniProt for cell surface proteins
 */
export async function searchUniProt(query: string, limit: number = 20): Promise<UniProtEntry[]> {
  try {
    // Query for cell surface proteins
    const searchQuery = query || "cell surface";
    const params = new URLSearchParams({
      query: `(${searchQuery}) AND (keyword:"KW-0998")`, // KW-0998 is Cell membrane
      format: "json",
      size: limit.toString(),
      fields: "accession,id,protein_name,gene_names,comment_subcellular_location,keywords",
    });

    const url = `https://rest.uniprot.org/uniprotkb/search?${params.toString()}`;
    console.log(`[UniProt] Fetching: ${searchQuery}`);

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      console.error(`[UniProt] API Error: ${response.status} ${response.statusText}`);
      return [];
    }

    const data: UniProtResponse = await response.json();
    console.log(`[UniProt] Found ${data.results?.length || 0} proteins for query: "${query}"`);

    return data.results || [];
  } catch (error) {
    console.error("[UniProt] Fetch error:", error);
    return [];
  }
}

/**
 * Get detailed information for a specific protein
 */
export async function getUniProtEntry(accession: string): Promise<UniProtEntry | null> {
  try {
    const url = `https://rest.uniprot.org/uniprotkb/${accession}.json`;
    const response = await fetch(url);

    if (!response.ok) {
      console.error(`[UniProt] Failed to fetch ${accession}`);
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`[UniProt] Error fetching ${accession}:`, error);
    return null;
  }
}

/**
 * Extract protein name from UniProt entry
 */
export function extractProteinName(entry: UniProtEntry): string {
  const recommended = entry.proteinDescription?.recommendedName?.fullName?.value;
  if (recommended) return recommended;

  const submitted = entry.proteinDescription?.submissionNames?.[0]?.fullName?.value;
  if (submitted) return submitted;

  return entry.uniProtkbId || "Unknown Protein";
}

/**
 * Extract gene name from UniProt entry
 */
export function extractGeneName(entry: UniProtEntry): string {
  return entry.genes?.[0]?.geneName?.value || entry.uniProtkbId || "Unknown Gene";
}

/**
 * Extract subcellular location from UniProt entry
 */
export function extractLocation(entry: UniProtEntry): string[] {
  const locationComments = entry.comments?.filter((c) => c.commentType === "SUBCELLULAR_LOCATION");
  const locations: string[] = [];

  locationComments?.forEach((comment) => {
    comment.locations?.forEach((loc) => {
      if (loc.location?.value) {
        locations.push(loc.location.value);
      }
    });
  });

  return locations;
}

/**
 * Check if protein is membrane-bound
 */
export function isMembraneBound(entry: UniProtEntry): boolean {
  const locations = extractLocation(entry);
  const membraneKeywords = ["Cell membrane", "Plasma membrane", "Membrane"];

  return locations.some((loc) =>
    membraneKeywords.some((keyword) => loc.includes(keyword))
  );
}

/**
 * Batch search for multiple proteins
 */
export async function searchMulitpleUniProt(genes: string[]): Promise<Map<string, UniProtEntry>> {
  const results = new Map<string, UniProtEntry>();

  for (const gene of genes) {
    try {
      const entries = await searchUniProt(gene, 1);
      if (entries.length > 0) {
        results.set(gene, entries[0]);
      }
    } catch (error) {
      console.error(`[UniProt] Error searching for ${gene}:`, error);
    }
  }

  return results;
}
