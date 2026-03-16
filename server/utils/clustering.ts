/**
 * Clustering utilities for Surface Protein Explorer
 * Implements k-means clustering on protein feature vectors
 */

interface ClusteringPoint {
  index: number;
  features: number[];
  clusterId?: number;
}

interface ClusteringResult {
  points: ClusteringPoint[];
  centroids: number[][];
  clusterAssignments: number[];
  iterations: number;
  inertia: number;
}

/**
 * Standardize (z-score normalize) feature matrix
 */
export function standardizeFeatures(features: number[][]): {
  scaled: number[][];
  means: number[];
  stds: number[];
} {
  const n = features.length;
  const d = features[0]?.length || 0;

  if (n === 0 || d === 0) {
    return { scaled: [], means: [], stds: [] };
  }

  const means: number[] = [];
  const stds: number[] = [];

  // Calculate means
  for (let j = 0; j < d; j++) {
    const col = features.map(row => row[j] || 0);
    means[j] = col.reduce((a, b) => a + b, 0) / n;
  }

  // Calculate standard deviations
  for (let j = 0; j < d; j++) {
    const col = features.map(row => row[j] || 0);
    const variance = col.reduce((sum, val) => sum + Math.pow(val - means[j], 2), 0) / n;
    stds[j] = Math.sqrt(variance || 1); // Avoid division by zero
  }

  // Normalize features
  const scaled = features.map(row =>
    row.map((val, j) => (stds[j] === 0 ? 0 : (val - means[j]) / stds[j]))
  );

  return { scaled, means, stds };
}

/**
 * Calculate Euclidean distance between two points
 */
function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Initialize centroids using k-means++ algorithm
 */
function initializeCentroidsKMeansPlusPlus(
  data: number[][],
  k: number
): number[][] {
  if (data.length === 0) return [];

  const centroids: number[][] = [];
  const distances: number[] = new Array(data.length).fill(0);

  // Choose first centroid randomly
  const firstIdx = Math.floor(Math.random() * data.length);
  centroids.push([...data[firstIdx]]);

  // Choose remaining k-1 centroids
  for (let c = 1; c < k; c++) {
    // Calculate distances to nearest centroid
    let totalDist = 0;
    for (let i = 0; i < data.length; i++) {
      const minDist = Math.min(
        ...centroids.map(centroid => euclideanDistance(data[i], centroid))
      );
      distances[i] = minDist * minDist;
      totalDist += distances[i];
    }

    // Choose next centroid with probability proportional to distance squared
    let random = Math.random() * totalDist;
    for (let i = 0; i < data.length; i++) {
      random -= distances[i];
      if (random <= 0) {
        centroids.push([...data[i]]);
        break;
      }
    }
  }

  return centroids.slice(0, k);
}

/**
 * Perform k-means clustering
 */
export function kMeansClustering(
  data: number[][],
  k: number,
  maxIterations: number = 100,
  tolerance: number = 1e-4
): ClusteringResult {
  if (data.length === 0 || k <= 0) {
    return {
      points: [],
      centroids: [],
      clusterAssignments: [],
      iterations: 0,
      inertia: 0,
    };
  }

  const k_clamped = Math.min(k, data.length);
  let centroids = initializeCentroidsKMeansPlusPlus(data, k_clamped);
  let clusterAssignments = new Array(data.length).fill(0);
  let prevInertia = Infinity;
  let iteration = 0;

  for (iteration = 0; iteration < maxIterations; iteration++) {
    // Assign each point to nearest centroid
    for (let i = 0; i < data.length; i++) {
      let minDist = Infinity;
      let bestCluster = 0;

      for (let c = 0; c < centroids.length; c++) {
        const dist = euclideanDistance(data[i], centroids[c]);
        if (dist < minDist) {
          minDist = dist;
          bestCluster = c;
        }
      }

      clusterAssignments[i] = bestCluster;
    }

    // Calculate new centroids
    const newCentroids: number[][] = [];
    for (let c = 0; c < centroids.length; c++) {
      const clusterPoints = data.filter((_, i) => clusterAssignments[i] === c);

      if (clusterPoints.length > 0) {
        const centroid = new Array(data[0].length).fill(0);
        for (let d = 0; d < data[0].length; d++) {
          centroid[d] =
            clusterPoints.reduce((sum, p) => sum + (p[d] || 0), 0) /
            clusterPoints.length;
        }
        newCentroids.push(centroid);
      } else {
        // Keep old centroid if no points assigned
        newCentroids.push([...centroids[c]]);
      }
    }

    // Calculate inertia (sum of squared distances)
    let inertia = 0;
    for (let i = 0; i < data.length; i++) {
      const dist = euclideanDistance(
        data[i],
        newCentroids[clusterAssignments[i]]
      );
      inertia += dist * dist;
    }

    // Check convergence
    if (Math.abs(prevInertia - inertia) < tolerance) {
      centroids = newCentroids;
      break;
    }

    prevInertia = inertia;
    centroids = newCentroids;
  }

  // Calculate final inertia
  let finalInertia = 0;
  for (let i = 0; i < data.length; i++) {
    const dist = euclideanDistance(data[i], centroids[clusterAssignments[i]]);
    finalInertia += dist * dist;
  }

  const points: ClusteringPoint[] = data.map((features, index) => ({
    index,
    features,
    clusterId: clusterAssignments[index],
  }));

  return {
    points,
    centroids,
    clusterAssignments,
    iterations: iteration + 1,
    inertia: finalInertia,
  };
}

/**
 * Calculate cluster statistics
 */
export interface ClusterStats {
  clusterId: number;
  size: number;
  centroid: number[];
  inertia: number;
  properties: Record<string, any>;
}

export function calculateClusterStats(
  clusteringResult: ClusteringResult,
  originalData: any[],
  featureNames: string[]
): ClusterStats[] {
  const stats: ClusterStats[] = [];

  for (let c = 0; c < clusteringResult.centroids.length; c++) {
    const pointsInCluster = clusteringResult.points.filter(
      p => p.clusterId === c
    );
    const indicesInCluster = pointsInCluster.map(p => p.index);
    const dataInCluster = indicesInCluster.map(i => originalData[i]);

    // Calculate inertia for this cluster
    let clusterInertia = 0;
    for (const idx of indicesInCluster) {
      const dist = euclideanDistance(
        clusteringResult.points[idx].features,
        clusteringResult.centroids[c]
      );
      clusterInertia += dist * dist;
    }

    // Build property statistics
    const properties: Record<string, any> = {
      dominantProteinFamily: findMostCommon(dataInCluster, "family"),
      dominantFunctionType: findMostCommon(dataInCluster, "function_type"),
      dominantExpression: findMostCommon(dataInCluster, "expression"),
      avgMolecularWeight: calculateMean(dataInCluster, "molecular_weight"),
      avgTransmembraneDomains: calculateMean(
        dataInCluster,
        "transmembrane_domains"
      ),
      avgGlycosylationSites: calculateMean(
        dataInCluster,
        "glycosylation_sites"
      ),
      avgExpressionLevel: calculateMean(dataInCluster, "expression_level"),
      avgConservation: calculateMean(dataInCluster, "evolutionary_conservation"),
    };

    stats.push({
      clusterId: c,
      size: indicesInCluster.length,
      centroid: clusteringResult.centroids[c],
      inertia: clusterInertia,
      properties,
    });
  }

  return stats;
}

/**
 * Helper: Find most common value in array of objects
 */
function findMostCommon(
  data: any[],
  property: string
): string | number | null {
  if (data.length === 0) return null;

  const counts: Record<string, number> = {};
  for (const item of data) {
    const value = item[property];
    counts[value] = (counts[value] || 0) + 1;
  }

  return Object.keys(counts).reduce((a, b) =>
    counts[a] > counts[b] ? a : b
  );
}

/**
 * Helper: Calculate mean of property in array
 */
function calculateMean(data: any[], property: string): number {
  if (data.length === 0) return 0;
  const sum = data.reduce((acc, item) => acc + (item[property] || 0), 0);
  return sum / data.length;
}

/**
 * Elbow method to find optimal number of clusters
 */
export function findOptimalK(
  data: number[][],
  maxK: number = 10
): { k: number; inertias: number[] } {
  const inertias: number[] = [];

  for (let k = 1; k <= Math.min(maxK, data.length); k++) {
    const result = kMeansClustering(data, k, 50);
    inertias.push(result.inertia);
  }

  // Simple elbow detection: find biggest drop in improvement
  let bestK = 1;
  let maxImprovement = 0;

  for (let i = 1; i < inertias.length; i++) {
    const improvement = inertias[i - 1] - inertias[i];
    const nextImprovement =
      i < inertias.length - 1 ? inertias[i] - inertias[i + 1] : 0;
    const drop = improvement - nextImprovement;

    if (drop > maxImprovement) {
      maxImprovement = drop;
      bestK = i + 1;
    }
  }

  return { k: bestK, inertias };
}
