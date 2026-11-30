import { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportButton } from "./ExportButton";
import { Target } from "@shared/api";

interface PriorityMatrixProps {
  targets: Target[];
  showExport?: boolean;
}

export function PriorityMatrix({ targets, showExport = true }: PriorityMatrixProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Plot dimensions
  const svgWidth = 1100;
  const svgHeight = 850;
  const padding = 100;
  const plotWidth = svgWidth - padding * 1.5;
  const plotHeight = svgHeight - padding * 1.5;

  // Calculate axis ranges based on real data
  const priorityScores = targets.map(t => t.priorityScore);
  const maxScore = Math.max(...priorityScores);
  const minScore = Math.min(...priorityScores);
  const scoreRange = Math.max(maxScore - minScore, 0.1);

  // Map evidence levels to Y values (0-10)
  const evidenceMap: Record<string, number> = {
    "Very High": 9,
    "High": 6,
    "Medium": 3,
    "Low": 1,
    "Validated": 10,
  };

  // Create normalized data points
  const plotData = targets.map(target => {
    const xNorm = (target.priorityScore - minScore) / scoreRange; // 0-1
    const yNorm = evidenceMap[target.membraneEvidence] || 5; // 1-10
    return {
      ...target,
      xNorm,
      yNorm,
    };
  });

  // Scale functions
  const xPixel = (val: number) => padding + val * plotWidth; // 0-1 to pixel
  const yPixel = (val: number) => svgHeight - padding - (val / 10) * plotHeight; // 1-10 to pixel

  // Tick marks for X axis (priority score)
  const xTickLabels = [
    { value: 0, label: minScore.toFixed(1) },
    { value: 0.25, label: (minScore + scoreRange * 0.25).toFixed(1) },
    { value: 0.5, label: (minScore + scoreRange * 0.5).toFixed(1) },
    { value: 0.75, label: (minScore + scoreRange * 0.75).toFixed(1) },
    { value: 1.0, label: maxScore.toFixed(1) },
  ];

  // Tick marks for Y axis (membrane evidence)
  const yTickLabels = [
    { value: 1, label: "Low" },
    { value: 3, label: "Medium" },
    { value: 6, label: "High" },
    { value: 9, label: "Very High" },
  ];

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "Premium":
        return "#9333ea";
      case "High":
        return "#3b82f6";
      case "Medium":
        return "#f59e0b";
      default:
        return "#6b7280";
    }
  };

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg md:text-xl">Priority Matrix: Tissue Specificity × Oncogenic Impact</CardTitle>
          {showExport && <ExportButton filename="priority-matrix" elementRef={ref} highResolution={true} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-4 overflow-auto w-full">
          <svg width="100%" height="auto" viewBox={`0 0 ${svgWidth} ${svgHeight + 280}`} preserveAspectRatio="xMidYMid meet" style={{ maxWidth: "100%", display: "block", margin: "0 auto" }}>
            {/* Grid lines */}
            {[...Array(6)].map((_, i) => {
              const xVal = (i / 5);
              const yVal = i;
              return (
                <g key={`grid-${i}`} opacity="0.2">
                  <line
                    x1={xPixel(xVal)}
                    y1={padding}
                    x2={xPixel(xVal)}
                    y2={svgHeight - padding}
                    stroke="#999"
                    strokeWidth="1"
                    strokeDasharray="4,4"
                  />
                  <line
                    x1={padding}
                    y1={yPixel(yVal)}
                    x2={svgWidth - padding * 0.5}
                    y2={yPixel(yVal)}
                    stroke="#999"
                    strokeWidth="1"
                    strokeDasharray="4,4"
                  />
                </g>
              );
            })}

            {/* Axes */}
            <line x1={padding} y1={svgHeight - padding} x2={svgWidth - padding * 0.5} y2={svgHeight - padding} stroke="#000" strokeWidth="3" />
            <line x1={padding} y1={padding} x2={padding} y2={svgHeight - padding} stroke="#000" strokeWidth="3" />

            {/* X-axis tick marks and labels */}
            {xTickLabels.map((tick, i) => {
              const x = xPixel(tick.value);
              return (
                <g key={`xtick-${i}`}>
                  <line x1={x} y1={svgHeight - padding} x2={x} y2={svgHeight - padding + 8} stroke="#000" strokeWidth="2" />
                  <text x={x} y={svgHeight - padding + 28} textAnchor="middle" fontSize="14" fontWeight="500" fill="#000">
                    {tick.label}
                  </text>
                </g>
              );
            })}

            {/* Y-axis tick marks and labels */}
            {yTickLabels.map((tick, i) => {
              const y = yPixel(tick.value);
              return (
                <g key={`ytick-${i}`}>
                  <line x1={padding - 8} y1={y} x2={padding} y2={y} stroke="#000" strokeWidth="2" />
                  <text x={padding - 15} y={y + 5} textAnchor="end" fontSize="14" fontWeight="500" fill="#000">
                    {tick.label}
                  </text>
                </g>
              );
            })}

            {/* X-axis label */}
            <text x={svgWidth / 2} y={svgHeight - 20} textAnchor="middle" fontSize="18" fontWeight="bold" fill="#000">
              Priority Score (Tissue Specificity Index)
            </text>

            {/* Y-axis label */}
            <text x={30} y={svgHeight / 2} textAnchor="middle" fontSize="18" fontWeight="bold" fill="#000" transform={`rotate(-90 30 ${svgHeight / 2})`}>
              Membrane Evidence Level
            </text>

            {/* Title */}
            <text x={svgWidth / 2} y={35} textAnchor="middle" fontSize="22" fontWeight="bold" fill="#000">
              Priority Matrix Analysis
            </text>

            {/* Data points */}
            {plotData.map((target, idx) => {
              const x = xPixel(target.xNorm);
              const y = yPixel(target.yNorm);
              const radius = 25 + (target.priorityScore / maxScore) * 30; // Scale bubble size

              if (isNaN(x) || isNaN(y) || !isFinite(x) || !isFinite(y)) {
                return null;
              }

              return (
                <g key={`${target.id}-${idx}`}>
                  <title>{`${target.gene}: Score ${target.priorityScore.toFixed(1)}`}</title>
                  <circle
                    cx={x}
                    cy={y}
                    r={Math.min(radius, 50)}
                    fill={getTierColor(target.priorityTier)}
                    opacity="0.75"
                    stroke="#000"
                    strokeWidth="1.5"
                  />
                  <text x={x} y={y + 5} textAnchor="middle" fontSize="11" fontWeight="bold" fill="white" pointerEvents="none">
                    {target.gene.substring(0, 8)}
                  </text>
                </g>
              );
            })}

            {/* Legend - BELOW THE PLOT */}
            <g>
              <rect x={50} y={svgHeight + 20} width={svgWidth - 100} height={240} fill="white" stroke="#999" strokeWidth="2" rx="8" />

              <text x={70} y={svgHeight + 50} fontSize={16} fontWeight="bold" fill="#000">
                Figure Legend:
              </text>

              {[
                { label: "Premium", color: "#9333ea" },
                { label: "High", color: "#3b82f6" },
                { label: "Medium", color: "#f59e0b" },
                { label: "Low", color: "#6b7280" },
              ].map((item, i) => (
                <g key={item.label}>
                  <circle cx={100 + (i % 2) * 350} cy={svgHeight + 85 + (Math.floor(i / 2) * 45)} r="7" fill={item.color} opacity="0.75" stroke="#000" strokeWidth="1.5" />
                  <text x={125 + (i % 2) * 350} y={svgHeight + 92 + (Math.floor(i / 2) * 45)} fontSize={13} fill="#000">
                    {item.label} Priority
                  </text>
                </g>
              ))}

              <text x={70} y={svgHeight + 185} fontSize={13} fill="#000">
                <tspan fontWeight="bold">Bubble Position:</tspan> X-axis (right) = higher priority score; Y-axis (up) = stronger membrane evidence (Low to Very High)
              </text>

              <text x={70} y={svgHeight + 210} fontSize={13} fill="#000">
                <tspan fontWeight="bold">Bubble Size:</tspan> Proportional to priority score magnitude — larger bubbles indicate higher scores
              </text>

              <text x={70} y={svgHeight + 235} fontSize={12} fill="#666">
                <tspan fontWeight="bold">Top-right quadrant:</tspan> Best therapeutic targets — high priority scores with strongest membrane localization evidence
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-3">
            <h4 className="font-semibold text-base">Figure Description</h4>
            <p className="text-sm text-muted-foreground">
              <strong>Two-dimensional drug target scoring framework:</strong>
              <br />
              <strong>X-axis:</strong> Priority Score (0-10) - integrates expression patterns, druggability, and cancer relevance
              <br />
              <strong>Y-axis:</strong> Membrane Evidence Level - validation strength from low (1) to very high (9)
              <br />
              <strong>Bubble Position:</strong> Higher = stronger surface localization evidence | Rightward = higher priority score
              <br />
              <strong>Bubble Color:</strong> Purple=Premium Priority | Blue=High | Orange=Medium | Gray=Low
              <br />
              <strong>Bubble Size:</strong> Proportional to priority score magnitude
              <br />
              <strong>Top-Right Quadrant:</strong> Best therapeutic targets - highest scores with strongest membrane evidence
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
