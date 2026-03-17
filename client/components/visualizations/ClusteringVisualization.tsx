import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ClusterData {
  clusterId: number;
  size: number;
  properties: {
    dominantProteinFamily: string;
    dominantFunctionType: string;
    dominantExpression: string;
    avgMolecularWeight: number;
    avgTransmembraneDomains: number;
    avgGlycosylationSites: number;
    avgExpressionLevel: number;
    avgConservation: number;
  };
}

interface ClusteringVisualizationProps {
  clusterStats: ClusterData[];
  title?: string;
}

export function ClusteringVisualization({
  clusterStats,
  title = "Cluster Distribution",
}: ClusteringVisualizationProps) {
  const maxSize = useMemo(
    () => Math.max(...clusterStats.map((c) => c.size), 1),
    [clusterStats]
  );

  const totalProteins = useMemo(
    () => clusterStats.reduce((sum, c) => sum + c.size, 0),
    [clusterStats]
  );

  const getClusterColor = (index: number): string => {
    const colors = [
      "#3b82f6", // blue
      "#ef4444", // red
      "#10b981", // green
      "#f59e0b", // amber
      "#8b5cf6", // purple
      "#ec4899", // pink
      "#14b8a6", // teal
      "#f97316", // orange
      "#06b6d4", // cyan
      "#6366f1", // indigo
      "#84cc16", // lime
      "#d946ef", // fuchsia
    ];
    return colors[index % colors.length];
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overview Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <p className="text-xs text-muted-foreground">Total Clusters</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-300">
              {clusterStats.length}
            </p>
          </div>
          <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
            <p className="text-xs text-muted-foreground">Total Proteins</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-300">
              {totalProteins}
            </p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950 rounded-lg">
            <p className="text-xs text-muted-foreground">Avg Cluster Size</p>
            <p className="text-2xl font-bold text-purple-600 dark:text-purple-300">
              {Math.round(totalProteins / clusterStats.length)}
            </p>
          </div>
        </div>

        {/* Cluster Distribution Bars */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Cluster Sizes</h4>
          {clusterStats.map((cluster) => (
            <div key={cluster.clusterId} className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Cluster {cluster.clusterId}</span>
                <span className="text-xs text-muted-foreground">
                  {cluster.size} proteins ({((cluster.size / totalProteins) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: `${(cluster.size / maxSize) * 100}%`,
                    backgroundColor: getClusterColor(cluster.clusterId),
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Cluster Details */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Cluster Characteristics</h4>
          <div className="grid grid-cols-1 gap-3">
            {clusterStats.map((cluster) => (
              <div
                key={cluster.clusterId}
                className="p-3 rounded-lg border bg-slate-50 dark:bg-slate-900"
                style={{ borderLeftColor: getClusterColor(cluster.clusterId), borderLeftWidth: "4px" }}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium text-sm">Cluster {cluster.clusterId}</p>
                    <p className="text-xs text-muted-foreground">
                      {cluster.size} proteins
                    </p>
                  </div>
                  <div
                    className="w-8 h-8 rounded-full"
                    style={{ backgroundColor: getClusterColor(cluster.clusterId) }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-muted-foreground">Family</p>
                    <p className="font-medium">{cluster.properties.dominantProteinFamily}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Function</p>
                    <p className="font-medium">{cluster.properties.dominantFunctionType}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Avg MW</p>
                    <p className="font-medium">
                      {(cluster.properties.avgMolecularWeight / 1000).toFixed(1)} kDa
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">TM Domains</p>
                    <p className="font-medium">
                      {cluster.properties.avgTransmembraneDomains.toFixed(1)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Expression</p>
                    <p className="font-medium">
                      {cluster.properties.avgExpressionLevel.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Conservation</p>
                    <p className="font-medium">
                      {(cluster.properties.avgConservation * 100).toFixed(0)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Visualization: Bubble Chart Style */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Size Distribution (Bubble View)</h4>
          <svg
            width="100%"
            height={300}
            viewBox="0 0 800 300"
            className="bg-slate-50 dark:bg-slate-900 rounded-lg"
          >
            {/* Grid background */}
            <defs>
              <pattern
                id="grid"
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#e5e7eb"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="800" height="300" fill="url(#grid)" />

            {/* Bubbles */}
            {clusterStats.map((cluster, idx) => {
              const angle = (idx / clusterStats.length) * Math.PI * 2;
              const radius = 120;
              const cx = 400 + Math.cos(angle) * radius;
              const cy = 150 + Math.sin(angle) * radius;
              const bubbleSize = Math.sqrt(cluster.size) * 8;

              return (
                <g key={cluster.clusterId}>
                  {/* Bubble */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={bubbleSize}
                    fill={getClusterColor(cluster.clusterId)}
                    opacity="0.7"
                    className="cursor-pointer transition-opacity hover:opacity-90"
                  />
                  {/* Label */}
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="text-xs font-bold fill-white pointer-events-none"
                  >
                    C{cluster.clusterId}
                  </text>
                  {/* Size label */}
                  <text
                    x={cx}
                    y={cy + bubbleSize + 20}
                    textAnchor="middle"
                    className="text-xs fill-slate-600 dark:fill-slate-400 pointer-events-none"
                  >
                    {cluster.size}
                  </text>
                </g>
              );
            })}

            {/* Center point */}
            <circle cx="400" cy="150" r="3" fill="#666" />
          </svg>
        </div>
      </CardContent>
    </Card>
  );
}
