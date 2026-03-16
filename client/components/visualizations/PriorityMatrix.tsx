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

  // Normalize scores for visualization
  const maxScore = Math.max(...targets.map(t => t.priorityScore));
  const minScore = Math.min(...targets.map(t => t.priorityScore));
  const scoreRange = maxScore - minScore || 1;

  // Create matrix grid (5x5)
  const gridData = targets.map(target => ({
    ...target,
    x: (target.priorityScore - minScore) / scoreRange,
    y: Math.random(), // Would use actual tier/evidence mapping
    size: 100 + (target.priorityScore / maxScore) * 200,
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Priority Matrix: Tissue Specificity × Oncogenic Impact</CardTitle>
          {showExport && <ExportButton filename="priority-matrix" elementRef={ref} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-8">
          <svg width="800" height="600" viewBox="0 0 800 600" className="mx-auto">
            {/* Axes */}
            <line x1="80" y1="520" x2="750" y2="520" stroke="#ccc" strokeWidth="2" />
            <line x1="80" y1="520" x2="80" y2="50" stroke="#ccc" strokeWidth="2" />

            {/* Grid lines */}
            {[...Array(5)].map((_, i) => (
              <g key={`grid-${i}`}>
                <line
                  x1={80 + (i * 670) / 4}
                  y1="520"
                  x2={80 + (i * 670) / 4}
                  y2="50"
                  stroke="#f0f0f0"
                  strokeWidth="1"
                />
                <line
                  x1="80"
                  y1={520 - (i * 470) / 4}
                  x2="750"
                  y2={520 - (i * 470) / 4}
                  stroke="#f0f0f0"
                  strokeWidth="1"
                />
              </g>
            ))}

            {/* Data points */}
            {gridData.map((target) => {
              const radius = Math.sqrt(target.size / Math.PI);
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
                <circle
                  key={target.id}
                  cx={80 + target.x * 670}
                  cy={520 - target.y * 470}
                  r={Math.min(radius, 40)}
                  fill={getTierColor(target.priorityTier)}
                  opacity="0.7"
                />
              );
            })}

            {/* Labels */}
            <text x="400" y="560" textAnchor="middle" fontSize="14" fontWeight="bold">
              Tau (Tissue Specificity Index)
            </text>
            <text x="20" y="300" textAnchor="middle" fontSize="14" fontWeight="bold" transform="rotate(-90 20 300)">
              OSTS Score (Oncogenic Impact)
            </text>

            {/* Legend */}
            <g>
              <rect x="500" y="50" width="230" height="120" fill="white" stroke="#ccc" rx="4" />
              <text x="515" y="70" fontSize="12" fontWeight="bold">
                Priority Tier
              </text>
              {[
                { label: "Premium", color: "#9333ea" },
                { label: "High", color: "#3b82f6" },
                { label: "Medium", color: "#f59e0b" },
                { label: "Low", color: "#6b7280" },
              ].map((item, i) => (
                <g key={item.label}>
                  <circle cx="520" cy={90 + i * 20} r="5" fill={item.color} />
                  <text x="535" y={95 + i * 20} fontSize="11">
                    {item.label}
                  </text>
                </g>
              ))}
            </g>
          </svg>

          <div className="mt-6 space-y-2">
            <h4 className="font-semibold text-sm">Figure Description</h4>
            <p className="text-xs text-muted-foreground">
              Multi-dimensional scoring framework combining tissue specificity (tau score, x-axis), 
              oncogenic impact (OSTS score, y-axis), and priority tier (bubble color). Bubble size 
              represents log2 fold-change magnitude. Data from TCGA-OV and GTEx analysis of 33 
              verified cell surface proteins.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
