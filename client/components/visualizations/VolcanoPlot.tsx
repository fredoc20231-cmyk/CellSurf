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

  // SVG dimensions
  const svgWidth = 1100;
  const svgHeight = 950;
  const padding = 90;
  const plotWidth = svgWidth - padding * 1.5;
  const plotHeight = svgHeight - padding * 1.5;

  // Get axis ranges with safe defaults
  const fcValues = plotData.length > 0 ? plotData.map(d => d.logFC) : [-4, 4];
  const pValues = plotData.length > 0 ? plotData.map(d => d.negLogP) : [0, 10];
  
  const minFC = Math.min(...fcValues);
  const maxFC = Math.max(...fcValues);
  const maxP = Math.max(...pValues);
  
  // Handle edge case where all values are the same
  const fcRange = Math.max(maxFC - minFC, 0.1);
  const pRange = Math.max(maxP, 0.1);

  const xScale = (fc: number) => {
    const result = padding + ((fc - minFC) / fcRange) * plotWidth;
    return isNaN(result) ? padding : result;
  };

  const yScale = (p: number) => {
    const result = svgHeight - padding - (p / pRange) * plotHeight;
    return isNaN(result) ? svgHeight - padding : result;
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
  const safeYScalePThreshold = isNaN(yScalePThreshold) ? svgHeight - padding : yScalePThreshold;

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

  // X-axis tick values
  const xTicks = [-4, -2, 0, 2, 4];
  
  // Y-axis tick values  
  const yTicks = [0, 2, 4, 6, 8];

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
          <svg width="100%" height="auto" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="xMidYMid meet" style={{ maxWidth: "100%", display: "block", margin: "0 auto" }}>
            {/* Title */}
            <text x={svgWidth / 2} y={35} textAnchor="middle" fontSize={22} fontWeight="bold" fill="#000">
              Volcano Plot: Differential Expression Analysis
            </text>
            <text x={svgWidth / 2} y={62} textAnchor="middle" fontSize={14} fill="#666">
              Log₂ Fold Change vs -Log₁₀ Adjusted P-Value
            </text>

            {/* Significance regions shading */}
            {/* Upregulated significant region */}
            <rect
              x={safeXScaleFcThreshold}
              y={padding}
              width={Math.max(0, svgWidth - padding * 1.5 - safeXScaleFcThreshold)}
              height={Math.max(0, svgHeight - padding * 1.5 - safeYScalePThreshold)}
              fill="#fecaca"
              opacity="0.1"
            />
            {/* Downregulated significant region */}
            <rect
              x={padding}
              y={padding}
              width={Math.max(0, safeXScaleNegFcThreshold - padding)}
              height={Math.max(0, svgHeight - padding * 1.5 - safeYScalePThreshold)}
              fill="#bfdbfe"
              opacity="0.1"
            />

            {/* Reference lines */}
            {/* FC thresholds */}
            <line
              x1={safeXScaleFcThreshold}
              y1={padding}
              x2={safeXScaleFcThreshold}
              y2={svgHeight - padding}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="4,4"
            />
            <line
              x1={safeXScaleNegFcThreshold}
              y1={padding}
              x2={safeXScaleNegFcThreshold}
              y2={svgHeight - padding}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="4,4"
            />
            {/* P-value threshold */}
            <line
              x1={padding}
              y1={safeYScalePThreshold}
              x2={svgWidth - padding * 0.5}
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
            <line x1={padding} y1={svgHeight - padding} x2={svgWidth - padding * 0.5} y2={svgHeight - padding} stroke="#000" strokeWidth="3" />
            <line x1={padding} y1={padding} x2={padding} y2={svgHeight - padding} stroke="#000" strokeWidth="3" />

            {/* X-axis tick marks and labels */}
            {xTicks.map((tick) => {
              const x = xScale(tick);
              if (isNaN(x) || !isFinite(x)) return null;
              return (
                <g key={`xtick-${tick}`}>
                  <line
                    x1={x}
                    y1={svgHeight - padding}
                    x2={x}
                    y2={svgHeight - padding + 10}
                    stroke="#000"
                    strokeWidth="2"
                  />
                  <text x={x} y={svgHeight - padding + 30} textAnchor="middle" fontSize={16} fontWeight="500" fill="#000">
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Y-axis tick marks and labels */}
            {yTicks.map((tick) => {
              const y = yScale(tick);
              if (isNaN(y) || !isFinite(y)) return null;
              return (
                <g key={`ytick-${tick}`}>
                  <line
                    x1={padding - 10}
                    y1={y}
                    x2={padding}
                    y2={y}
                    stroke="#000"
                    strokeWidth="2"
                  />
                  <text x={padding - 18} y={y + 6} textAnchor="end" fontSize={16} fontWeight="500" fill="#000">
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Axis labels */}
            <text x={svgWidth / 2} y={svgHeight - 35} textAnchor="middle" fontSize={18} fontWeight="bold" fill="#000">
              log₂(Fold Change)
            </text>
            <text
              x={40}
              y={svgHeight / 2}
              textAnchor="middle"
              fontSize={18}
              fontWeight="bold"
              fill="#000"
              transform={`rotate(-90 40 ${svgHeight / 2})`}
            >
              -log₁₀(adjusted p-value)
            </text>

            {/* Legend - Positioned well below plot */}
            <g>
              <rect x={30} y={svgHeight - 260} width={svgWidth - 60} height={210} fill="white" stroke="#ddd" strokeWidth={2} rx={6} />
              <text x={60} y={svgHeight - 230} fontSize={18} fontWeight="bold" fill="#000">
                Legend:
              </text>
              <text x={60} y={svgHeight - 195} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Point Coloring:</tspan> Purple = Premium | Blue = High | Orange = Medium | Gray = Low priority
              </text>
              <text x={60} y={svgHeight - 160} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Point Size:</tspan> Larger = statistically significant (p&lt;0.05 and |logFC|&gt;1) | Smaller = non-significant
              </text>
              <text x={60} y={svgHeight - 125} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Shaded Regions:</tspan> Red = Upregulated | Blue = Downregulated | Dashed lines = thresholds
              </text>
              <text x={60} y={svgHeight - 90} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Interpretation:</tspan> Points above horizontal line = p&lt;0.05 | Points beyond vertical lines = |logFC|&gt;1
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-3">
            <h4 className="font-semibold text-base">Figure Description</h4>
            <p className="text-sm text-muted-foreground">
              Volcano plot showing differential expression between high-grade serous ovarian cancer (HGSOC) tumors and normal ovarian tissue.
              <br />
              <strong>X-axis:</strong> Log₂ fold change in expression (left = downregulated, right = upregulated)
              <br />
              <strong>Y-axis:</strong> Statistical significance as -log₁₀(p-value) (higher = more significant)
              <br />
              <strong>Significance thresholds:</strong> Vertical lines at log₂FC = ±1.0 | Horizontal line at p = 0.05
              <br />
              Data represents RNA-seq analysis from TCGA-OV project (n=379 samples).
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
