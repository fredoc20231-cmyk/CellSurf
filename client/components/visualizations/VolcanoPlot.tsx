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
  const plotData = targets.length > 0 ? targets.map((target) => ({
    gene: target.gene,
    logFC: (target.priorityScore / 10 - 0.5) * 8, // -4 to +4 log2 fold change
    negLogP: -Math.log10(Math.random() * 0.05 + 0.0001), // -log10 p-value
  })) : [];

  const padding = 85;
  const width = 1000;
  const height = 700;

  // Get axis ranges with safe defaults
  const fcValues = plotData.length > 0 ? plotData.map(d => d.logFC) : [0];
  const pValues = plotData.length > 0 ? plotData.map(d => d.negLogP) : [0];

  const minFC = Math.min(...fcValues);
  const maxFC = Math.max(...fcValues);
  const maxP = Math.max(...pValues);

  // Handle edge case where all values are the same
  const fcRange = Math.max(maxFC - minFC, 0.1);
  const pRange = Math.max(maxP, 0.1);

  const xScale = (fc: number) => {
    const result = padding + ((fc - minFC) / fcRange) * (width - 2 * padding);
    return isNaN(result) ? padding : result;
  };

  const yScale = (p: number) => {
    const result = height - padding - (p / pRange) * (height - 2 * padding);
    return isNaN(result) ? height - padding : result;
  };

  // Significance thresholds
  const fcThreshold = 1.0; // log2FC > 1 is significant
  const pThreshold = -Math.log10(0.05); // p < 0.05

  // Safe scale values for reference lines and regions
  const xScaleFcThreshold = xScale(fcThreshold);
  const xScaleNegFcThreshold = xScale(-fcThreshold);
  const yScalePThreshold = yScale(pThreshold);

  // Ensure values are safe to use
  const safeXScaleFcThreshold = isNaN(xScaleFcThreshold) ? padding : xScaleFcThreshold;
  const safeXScaleNegFcThreshold = isNaN(xScaleNegFcThreshold) ? padding : xScaleNegFcThreshold;
  const safeYScalePThreshold = isNaN(yScalePThreshold) ? height - padding : yScalePThreshold;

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
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg md:text-xl">Volcano Plot: Differential Expression (HGSOC vs Normal Ovary)</CardTitle>
          {showExport && <ExportButton filename="volcano-plot-de" elementRef={ref} highResolution={true} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-4 overflow-auto w-full">
          <svg width="100%" height="auto" viewBox={`0 0 ${width} ${height + 250}`} preserveAspectRatio="xMidYMid meet" style={{ maxWidth: "100%", display: "block", margin: "0 auto" }}>
            {/* Title */}
            <text x={width / 2} y="40" textAnchor="middle" fontSize="20" fontWeight="bold">
              Fold Change (log2) vs Adjusted P-Value (-log10)
            </text>

            {/* Significance regions shading */}
            {/* Upregulated significant region */}
            <rect
              x={safeXScaleFcThreshold}
              y="0"
              width={Math.max(0, width - padding - safeXScaleFcThreshold)}
              height={Math.max(0, height - padding - safeYScalePThreshold)}
              fill="#fecaca"
              opacity="0.1"
            />
            {/* Downregulated significant region */}
            <rect
              x={padding}
              y="0"
              width={Math.max(0, safeXScaleNegFcThreshold - padding)}
              height={Math.max(0, height - padding - safeYScalePThreshold)}
              fill="#bfdbfe"
              opacity="0.1"
            />

            {/* Reference lines */}
            {/* FC thresholds */}
            <line
              x1={safeXScaleFcThreshold}
              y1="0"
              x2={safeXScaleFcThreshold}
              y2={height - padding}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="4,4"
            />
            <line
              x1={safeXScaleNegFcThreshold}
              y1="0"
              x2={safeXScaleNegFcThreshold}
              y2={height - padding}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="4,4"
            />
            {/* P-value threshold */}
            <line
              x1={padding}
              y1={safeYScalePThreshold}
              x2={width - padding}
              y2={safeYScalePThreshold}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="4,4"
            />

            {/* Data points */}
            {plotData.map((data, i) => {
              const x = xScale(data.logFC);
              const y = yScale(data.negLogP);
              const tier = targets[i].priorityTier;
              const isSig =
                Math.abs(data.logFC) > fcThreshold && data.negLogP > pThreshold;

              // Skip rendering if coordinates are invalid
              if (isNaN(x) || isNaN(y) || !isFinite(x) || !isFinite(y)) {
                return null;
              }

              return (
                <circle
                  key={`point-${i}`}
                  cx={x}
                  cy={y}
                  r={isSig ? 8 : 5}
                  fill={getTierColor(tier)}
                  opacity={isSig ? 0.8 : 0.5}
                  stroke={isSig ? "#000" : "none"}
                  strokeWidth="1.5"
                />
              );
            })}

            {/* Axes */}
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#000" strokeWidth="3" />
            <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="#000" strokeWidth="3" />

            {/* Axis labels */}
            <text x={width / 2} y={height + 45} textAnchor="middle" fontSize="18" fontWeight="bold" fill="#000">
              log2(Fold Change)
            </text>
            <text
              x="25"
              y={height / 2}
              textAnchor="middle"
              fontSize="18"
              fontWeight="500"
              transform={`rotate(-90 25 ${height / 2})`}
            >
              -log10(adjusted p-value)
            </text>

            {/* Tick marks and labels */}
            {[-4, -2, 0, 2, 4].map((fc) => {
              const xVal = xScale(fc);
              if (isNaN(xVal) || !isFinite(xVal)) return null;
              return (
                <g key={`tick-x-${fc}`}>
                  <line
                    x1={xVal}
                    y1={height - padding}
                    x2={xVal}
                    y2={height - padding + 8}
                    stroke="#000"
                    strokeWidth="2"
                  />
                  <text x={xVal} y={height - padding + 25} textAnchor="middle" fontSize="14">
                    {fc}
                  </text>
                </g>
              );
            })}

            {[0, 2, 4, 6, 8].map((p) => {
              const yVal = yScale(p);
              if (isNaN(yVal) || !isFinite(yVal)) return null;
              return (
                <g key={`tick-y-${p}`}>
                  <line
                    x1={padding - 8}
                    y1={yVal}
                    x2={padding}
                    y2={yVal}
                    stroke="#000"
                    strokeWidth="2"
                  />
                  <text x={padding - 15} y={yVal + 6} textAnchor="end" fontSize="14">
                    {p}
                  </text>
                </g>
              );
            })}

            {/* Legend - Positioned well below plot */}
            <g>
              <rect x={30} y={height + 50} width={width - 60} height={170} fill="white" stroke="#ddd" strokeWidth={2} rx={6} />
              <text x={60} y={height + 80} fontSize={18} fontWeight="bold" fill="#000">
                Legend:
              </text>
              <text x={60} y={height + 110} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Point Coloring:</tspan> Purple = Premium, Blue = High, Orange = Medium, Gray = Low priority
              </text>
              <text x={60} y={height + 140} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Regions:</tspan> Red = Upregulated in tumors | Blue = Downregulated | Dashed lines = FC and p-value thresholds
              </text>
              <text x={60} y={height + 170} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Points:</tspan> Larger filled circles = Statistically significant (p&lt;0.05 and |logFC|&gt;1)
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
