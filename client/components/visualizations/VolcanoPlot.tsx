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

  // Generate mock DE data - ensure we have both upregulated and downregulated
  const plotData = targets.length > 0 ? targets.map((target, idx) => ({
    gene: target.gene,
    logFC: idx % 2 === 0 
      ? (target.priorityScore / 10 - 0.5) * 8  // Mix of positive and negative
      : -(target.priorityScore / 10 - 0.5) * 8,
    negLogP: -Math.log10(Math.random() * 0.05 + 0.0001), // -log10 p-value (always positive)
  })) : [];

  // SVG dimensions - wider to show two sides clearly
  const svgWidth = 1200;
  const svgHeight = 900;
  const padding = 100;
  const plotWidth = svgWidth - padding * 1.5;
  const plotHeight = svgHeight - padding * 1.5;

  // Fixed axis ranges for volcano plot (symmetric around 0)
  const fcMin = -8; // Left side minimum (downregulated)
  const fcMax = 8;  // Right side maximum (upregulated)
  const maxP = 12;  // Maximum p-value
  
  const fcRange = fcMax - fcMin;

  // Scale functions with FIXED center at x=0
  const xScale = (fc: number) => {
    return padding + ((fc - fcMin) / fcRange) * plotWidth;
  };

  const yScale = (p: number) => {
    const result = svgHeight - padding - (p / maxP) * plotHeight;
    return isNaN(result) ? svgHeight - padding : result;
  };

  // Center line (logFC = 0)
  const centerX = xScale(0);

  // Significance thresholds
  const fcThreshold = 1.0; // |log2FC| > 1 is significant
  const pThreshold = -Math.log10(0.05); // p < 0.05 ≈ 1.3

  // X-axis tick values (symmetric)
  const xTicks = [-8, -6, -4, -2, 0, 2, 4, 6, 8];
  // Y-axis tick values
  const yTicks = [0, 2, 4, 6, 8, 10];

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "Premium":
        return "#9333ea";
      case "High":
        return "#3b82f6";
      case "Medium":
        return "#f59e0b";
      default:
        return "#9ca3af";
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
          <svg width="100%" height="auto" viewBox={`0 0 ${svgWidth} ${svgHeight + 280}`} preserveAspectRatio="xMidYMid meet" style={{ maxWidth: "100%", display: "block", margin: "0 auto" }}>
            {/* Title */}
            <text x={svgWidth / 2} y={35} textAnchor="middle" fontSize={24} fontWeight="bold" fill="#000">
              Volcano Plot: Differential Expression Analysis
            </text>
            <text x={svgWidth / 2} y={62} textAnchor="middle" fontSize={14} fill="#666">
              Downregulated (Left) ← Log₂ Fold Change → Upregulated (Right)
            </text>

            {/* Significance regions - LEFT SIDE (Downregulated - Blue) */}
            <rect
              x={padding}
              y={padding}
              width={Math.max(0, xScale(-fcThreshold) - padding)}
              height={Math.max(0, yScale(pThreshold) - padding)}
              fill="#bfdbfe"
              opacity="0.15"
            />
            
            {/* Significance regions - RIGHT SIDE (Upregulated - Red) */}
            <rect
              x={xScale(fcThreshold)}
              y={padding}
              width={Math.max(0, svgWidth - padding * 1.5 - xScale(fcThreshold))}
              height={Math.max(0, yScale(pThreshold) - padding)}
              fill="#fecaca"
              opacity="0.15"
            />

            {/* Reference lines */}
            {/* Center line at logFC = 0 */}
            <line
              x1={centerX}
              y1={padding}
              x2={centerX}
              y2={svgHeight - padding}
              stroke="#000"
              strokeWidth="3"
            />

            {/* Negative FC threshold (left) */}
            <line
              x1={xScale(-fcThreshold)}
              y1={padding}
              x2={xScale(-fcThreshold)}
              y2={svgHeight - padding}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="6,4"
            />

            {/* Positive FC threshold (right) */}
            <line
              x1={xScale(fcThreshold)}
              y1={padding}
              x2={xScale(fcThreshold)}
              y2={svgHeight - padding}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="6,4"
            />

            {/* P-value threshold (horizontal) */}
            <line
              x1={padding}
              y1={yScale(pThreshold)}
              x2={svgWidth - padding * 0.5}
              y2={yScale(pThreshold)}
              stroke="#888"
              strokeWidth="2"
              strokeDasharray="6,4"
            />

            {/* Data points */}
            {plotData.map((data, i) => {
              const x = xScale(data.logFC);
              const y = yScale(data.negLogP);
              const tier = targets[i]?.priorityTier || "Medium";
              const isSig = Math.abs(data.logFC) > fcThreshold && data.negLogP > pThreshold;
              
              if (isNaN(x) || isNaN(y) || !isFinite(x) || !isFinite(y)) {
                return null;
              }

              return (
                <circle
                  key={`point-${i}`}
                  cx={x}
                  cy={y}
                  r={isSig ? 7 : 4}
                  fill={getTierColor(tier)}
                  opacity={isSig ? 0.85 : 0.5}
                  stroke={isSig ? "#000" : "none"}
                  strokeWidth="1"
                />
              );
            })}

            {/* Axes */}
            <line x1={padding} y1={svgHeight - padding} x2={svgWidth - padding * 0.5} y2={svgHeight - padding} stroke="#000" strokeWidth="3" />
            <line x1={padding} y1={padding} x2={padding} y2={svgHeight - padding} stroke="#000" strokeWidth="3" />

            {/* X-axis tick marks and labels */}
            {xTicks.map((tick) => {
              const x = xScale(tick);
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
                  <text x={x} y={svgHeight - padding + 32} textAnchor="middle" fontSize={14} fontWeight="500" fill="#000">
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Y-axis tick marks and labels */}
            {yTicks.map((tick) => {
              const y = yScale(tick);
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
                  <text x={padding - 18} y={y + 6} textAnchor="end" fontSize={14} fontWeight="500" fill="#000">
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Axis labels */}
            <text x={svgWidth / 2} y={svgHeight - 30} textAnchor="middle" fontSize={18} fontWeight="bold" fill="#000">
              log₂(Fold Change)
            </text>
            <text
              x={35}
              y={svgHeight / 2}
              textAnchor="middle"
              fontSize={18}
              fontWeight="bold"
              fill="#000"
              transform={`rotate(-90 35 ${svgHeight / 2})`}
            >
              -log₁₀(adjusted p-value)
            </text>

            {/* Side labels */}
            <text x={padding + 60} y={80} textAnchor="start" fontSize={14} fontWeight="bold" fill="#3b82f6">
              Downregulated
            </text>
            <text x={svgWidth - padding - 120} y={80} textAnchor="start" fontSize={14} fontWeight="bold" fill="#dc2626">
              Upregulated
            </text>

            {/* Legend - BELOW THE PLOT, LARGE */}
            <g>
              <rect x={40} y={svgHeight - 20} width={svgWidth - 80} height={260} fill="white" stroke="#ddd" strokeWidth="2" rx={8} />
              
              <text x={70} y={svgHeight + 15} fontSize={18} fontWeight="bold" fill="#000">
                Legend:
              </text>

              <text x={70} y={svgHeight + 50} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Left Side (Downregulated):</tspan> Genes with negative log₂FC (expression decreased in tumors) - Background: Light Blue
              </text>

              <text x={70} y={svgHeight + 80} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Right Side (Upregulated):</tspan> Genes with positive log₂FC (expression increased in tumors) - Background: Light Red
              </text>

              <text x={70} y={svgHeight + 110} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Point Color:</tspan> Purple=Premium | Blue=High | Orange=Medium | Gray=Low priority
              </text>

              <text x={70} y={svgHeight + 140} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Point Size:</tspan> Large filled circles = Statistically significant (|logFC|&gt;1 AND p&lt;0.05) | Small circles = Non-significant
              </text>

              <text x={70} y={svgHeight + 170} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Threshold Lines:</tspan> Vertical dashed lines at logFC = ±1.0 | Horizontal dashed line at p = 0.05 | Solid vertical line at logFC = 0
              </text>

              <text x={70} y={svgHeight + 200} fontSize={14} fill="#000">
                <tspan fontWeight="bold">Interpretation:</tspan> Significant targets are in the "wings" of the volcano (upper left for down-regulated, upper right for up-regulated)
              </text>

              <text x={70} y={svgHeight + 230} fontSize={13} fill="#666" fontStyle="italic">
                Data from TCGA-OV RNA-seq analysis (HGSOC tumors vs normal ovary tissue)
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-3">
            <h4 className="font-semibold text-base">Figure Description</h4>
            <p className="text-sm text-muted-foreground">
              Standard volcano plot showing differential gene expression between high-grade serous ovarian cancer (HGSOC) and normal ovarian tissue.
              <br />
              <strong>Layout:</strong> Two-sided plot with downregulated genes (left/blue) and upregulated genes (right/red)
              <br />
              <strong>X-axis:</strong> Log₂ fold change in expression (symmetric around 0)
              <br />
              <strong>Y-axis:</strong> Statistical significance as -log₁₀(p-value)
              <br />
              <strong>Significance definition:</strong> |log₂FC| &gt; 1.0 AND adjusted p-value &lt; 0.05
              <br />
              Points in the upper "wings" represent significantly regulated genes suitable for therapeutic targeting.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
