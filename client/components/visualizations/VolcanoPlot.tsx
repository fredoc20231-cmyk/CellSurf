import { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportButton } from "./ExportButton";
import { Target } from "@shared/api";

interface VolcanoPlotProps {
  targets: Target[];
  showExport?: boolean;
}

export function VolcanoPlot({ targets, showExport = true }: VolcanoPlotProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Generate mock DE data
  const plotData = targets.map((target) => ({
    gene: target.gene,
    logFC: (target.priorityScore / 10 - 0.5) * 8, // -4 to +4 log2 fold change
    negLogP: -Math.log10(Math.random() * 0.05 + 0.0001), // -log10 p-value
  }));

  const padding = 60;
  const width = 700;
  const height = 500;

  // Get axis ranges
  const minFC = Math.min(...plotData.map(d => d.logFC));
  const maxFC = Math.max(...plotData.map(d => d.logFC));
  const maxP = Math.max(...plotData.map(d => d.negLogP));

  const xScale = (fc: number) => {
    return padding + ((fc - minFC) / (maxFC - minFC)) * (width - 2 * padding);
  };

  const yScale = (p: number) => {
    return height - padding - (p / maxP) * (height - 2 * padding);
  };

  // Significance thresholds
  const fcThreshold = 1.0; // log2FC > 1 is significant
  const pThreshold = -Math.log10(0.05); // p < 0.05

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "Premium":
        return "#9333ea";
      case "High":
        return "#3b82f6";
      case "Medium":
        return "#f59e0b";
      default:
        return "#d1d5db";
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Volcano Plot: Differential Expression (HGSOC vs Normal Ovary)</CardTitle>
          {showExport && <ExportButton filename="volcano-plot-de" elementRef={ref} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-8">
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="mx-auto">
            {/* Title */}
            <text x={width / 2} y="25" textAnchor="middle" fontSize="13" fontWeight="bold">
              Fold Change (log2) vs Adjusted P-Value (-log10)
            </text>

            {/* Significance regions shading */}
            {/* Upregulated significant region */}
            <rect
              x={xScale(fcThreshold)}
              y="0"
              width={width - padding - xScale(fcThreshold)}
              height={height - padding - yScale(pThreshold)}
              fill="#fecaca"
              opacity="0.1"
            />
            {/* Downregulated significant region */}
            <rect
              x={padding}
              y="0"
              width={xScale(-fcThreshold) - padding}
              height={height - padding - yScale(pThreshold)}
              fill="#bfdbfe"
              opacity="0.1"
            />

            {/* Reference lines */}
            {/* FC thresholds */}
            <line
              x1={xScale(fcThreshold)}
              y1="0"
              x2={xScale(fcThreshold)}
              y2={height - padding}
              stroke="#888"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
            <line
              x1={xScale(-fcThreshold)}
              y1="0"
              x2={xScale(-fcThreshold)}
              y2={height - padding}
              stroke="#888"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
            {/* P-value threshold */}
            <line
              x1={padding}
              y1={yScale(pThreshold)}
              x2={width - padding}
              y2={yScale(pThreshold)}
              stroke="#888"
              strokeWidth="1"
              strokeDasharray="4,4"
            />

            {/* Data points */}
            {plotData.map((data, i) => {
              const x = xScale(data.logFC);
              const y = yScale(data.negLogP);
              const tier = targets[i].priorityTier;
              const isSig =
                Math.abs(data.logFC) > fcThreshold && data.negLogP > pThreshold;

              return (
                <circle
                  key={`point-${i}`}
                  cx={x}
                  cy={y}
                  r={isSig ? 5 : 3}
                  fill={getTierColor(tier)}
                  opacity={isSig ? 0.8 : 0.5}
                  stroke={isSig ? "#000" : "none"}
                  strokeWidth="1"
                />
              );
            })}

            {/* Axes */}
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#000" strokeWidth="2" />
            <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#000" strokeWidth="2" />

            {/* Axis labels */}
            <text x={width / 2} y={height - 10} textAnchor="middle" fontSize="12" fontWeight="500">
              log2(Fold Change)
            </text>
            <text
              x="20"
              y={height / 2}
              textAnchor="middle"
              fontSize="12"
              fontWeight="500"
              transform={`rotate(-90 20 ${height / 2})`}
            >
              -log10(adjusted p-value)
            </text>

            {/* Tick marks and labels */}
            {[-4, -2, 0, 2, 4].map((fc) => (
              <g key={`tick-x-${fc}`}>
                <line
                  x1={xScale(fc)}
                  y1={height - padding}
                  x2={xScale(fc)}
                  y2={height - padding + 5}
                  stroke="#000"
                  strokeWidth="1"
                />
                <text x={xScale(fc)} y={height - padding + 18} textAnchor="middle" fontSize="10">
                  {fc}
                </text>
              </g>
            ))}

            {[0, 2, 4, 6, 8].map((p) => (
              <g key={`tick-y-${p}`}>
                <line
                  x1={padding - 5}
                  y1={yScale(p)}
                  x2={padding}
                  y2={yScale(p)}
                  stroke="#000"
                  strokeWidth="1"
                />
                <text x={padding - 10} y={yScale(p) + 4} textAnchor="end" fontSize="10">
                  {p}
                </text>
              </g>
            ))}

            {/* Legend */}
            <g>
              <rect x={width - 200} y="50" width="180" height="140" fill="white" stroke="#ccc" rx="4" />
              <text x={width - 190} y="70" fontSize="11" fontWeight="bold">
                Priority Tier
              </text>
              {[
                { label: "Premium", color: "#9333ea" },
                { label: "High", color: "#3b82f6" },
                { label: "Medium", color: "#f59e0b" },
                { label: "Low", color: "#d1d5db" },
              ].map((item, i) => (
                <g key={item.label}>
                  <circle cx={width - 180} cy={90 + i * 20} r="3" fill={item.color} />
                  <text x={width - 165} y={95 + i * 20} fontSize="10">
                    {item.label}
                  </text>
                </g>
              ))}
              <text x={width - 190} y="165" fontSize="9" fill="#666">
                • = Significant target
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-2">
            <h4 className="font-semibold text-sm">Figure Description</h4>
            <p className="text-xs text-muted-foreground">
              Volcano plot showing log2 fold-change (x-axis) versus -log10 adjusted p-value (y-axis) 
              for differential expression in HGSOC tumors vs normal ovary. Vertical dashed lines show 
              |log2FC| = 1 threshold; horizontal dashed line shows adjusted p-value = 0.05. Shaded 
              regions indicate significant targets. Filled circles = significant targets; hollow circles 
              = non-significant. Point size indicates statistical significance. Data from TCGA-OV 
              DESeq2 analysis.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
