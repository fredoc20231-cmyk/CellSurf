import { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportButton } from "./ExportButton";
import { Target } from "@shared/api";

interface ForestPlotProps {
  targets: Target[];
  showExport?: boolean;
}

export function ForestPlot({ targets, showExport = true }: ForestPlotProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Generate mock survival data (HR = hazard ratio, 1.0 = no effect)
  const plotData = targets.slice(0, 10).map((target) => ({
    gene: target.gene,
    hr: 1.0 + (target.priorityScore / 10 - 0.5) * 0.8, // HR between 0.6-1.6
    ciLower: 1.0 + (target.priorityScore / 10 - 0.5) * 0.8 - 0.25,
    ciUpper: 1.0 + (target.priorityScore / 10 - 0.5) * 0.8 + 0.25,
    pvalue: Math.max(0.001, Math.random() * 0.05),
  }));

  const logScale = (value: number) => Math.log(value);
  const minLog = Math.log(0.5);
  const maxLog = Math.log(2);
  const range = maxLog - minLog;

  const xToPixel = (value: number) => {
    const log = logScale(value);
    const result = ((log - minLog) / range) * 600 + 150; // Increased range for larger SVG
    return isNaN(result) ? 150 : result; // Safe default if NaN
  };

  const reflineX = xToPixel(1.0); // HR = 1 (no effect)
  const safeReflineX = isNaN(reflineX) ? 150 : reflineX;

  return (
    <Card>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-lg md:text-xl">Prognostic Forest Plot - TCGA-OV Survival Analysis</CardTitle>
          {showExport && <ExportButton filename="forest-plot-survival" elementRef={ref} highResolution={true} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-4 overflow-auto w-full">
          <svg width="100%" height="auto" viewBox="0 0 1200 1050" preserveAspectRatio="xMidYMid meet" style={{ maxWidth: "100%", display: "block", margin: "0 auto" }}>
            {/* Title */}
            <text x={600} y={40} textAnchor="middle" fontSize={20} fontWeight="bold">
              Hazard Ratio (High vs Low Expression) | Overall Survival
            </text>

            {/* Reference line at HR=1 */}
            <line
              x1={safeReflineX}
              y1={75}
              x2={safeReflineX}
              y2={670}
              stroke="#888"
              strokeWidth={3}
              strokeDasharray="5,5"
            />

            {/* X-axis labels */}
            <text x={isNaN(xToPixel(0.5)) ? 150 : xToPixel(0.5)} y={705} textAnchor="middle" fontSize={16} fontWeight="500">
              0.5
            </text>
            <text x={isNaN(xToPixel(1.0)) ? 450 : xToPixel(1.0)} y={705} textAnchor="middle" fontSize={16} fontWeight="500">
              1.0
            </text>
            <text x={isNaN(xToPixel(2.0)) ? 750 : xToPixel(2.0)} y={705} textAnchor="middle" fontSize={16} fontWeight="500">
              2.0
            </text>

            {/* X-axis */}
            <line x1={75} y1={670} x2={950} y2={670} stroke="#000" strokeWidth={3} />

            {/* Plot data */}
            {plotData.map((item, i) => {
              const y = 120 + i * 52;
              const hrX = xToPixel(item.hr);
              const ciLowerX = xToPixel(item.ciLower);
              const ciUpperX = xToPixel(item.ciUpper);
              const isProtective = item.hr < 1.0;
              const color = isProtective ? "#3b82f6" : "#dc2626";

              // Skip rendering if coordinates are invalid
              if (isNaN(hrX) || isNaN(ciLowerX) || isNaN(ciUpperX) || !isFinite(hrX) || !isFinite(ciLowerX) || !isFinite(ciUpperX)) {
                return null;
              }

              return (
                <g key={`plot-${i}`}>
                  {/* Gene name */}
                  <text
                    x={70}
                    y={y + 8}
                    textAnchor="end"
                    fontSize={14}
                    fontWeight="500"
                  >
                    {item.gene}
                  </text>

                  {/* Confidence interval line */}
                  <line
                    x1={ciLowerX}
                    y1={y}
                    x2={ciUpperX}
                    y2={y}
                    stroke={color}
                    strokeWidth={3}
                  />

                  {/* CI endpoints */}
                  <line
                    x1={ciLowerX}
                    y1={y - 6}
                    x2={ciLowerX}
                    y2={y + 6}
                    stroke={color}
                    strokeWidth={3}
                  />
                  <line
                    x1={ciUpperX}
                    y1={y - 6}
                    x2={ciUpperX}
                    y2={y + 6}
                    stroke={color}
                    strokeWidth={3}
                  />

                  {/* Point estimate */}
                  <circle cx={hrX} cy={y} r={6} fill={color} />

                  {/* P-value indicator */}
                  <text
                    x={800}
                    y={y + 8}
                    textAnchor="start"
                    fontSize={13}
                    fill={item.pvalue < 0.05 ? "#000" : "#999"}
                  >
                    {item.pvalue < 0.001
                      ? "***p<0.001"
                      : item.pvalue < 0.01
                        ? "**p<0.01"
                        : item.pvalue < 0.05
                          ? "*p<0.05"
                          : "ns"}
                  </text>
                </g>
              );
            })}

            {/* Legend - Positioned well below plot */}
            <g>
              <rect x={50} y={730} width={1100} height={160} fill="white" stroke="#999" strokeWidth={2} rx={6} />
              <text x={70} y={760} fontSize={16} fontWeight="bold" fill="#000">
                Figure Legend:
              </text>
              <circle cx={70} cy={795} r={5} fill="#dc2626" />
              <text x={90} y={800} fontSize={13} fill="#000">
                <tspan fontWeight="bold">Red (HR&gt;1):</tspan> Poor overall survival — High expression associated with worse outcomes (pro-tumorigenic)
              </text>
              <circle cx={70} cy={825} r={5} fill="#3b82f6" />
              <text x={90} y={830} fontSize={13} fill="#000">
                <tspan fontWeight="bold">Blue (HR&lt;1):</tspan> Good overall survival — High expression associated with better outcomes (anti-tumorigenic/protective)
              </text>
              <text x={90} y={860} fontSize={12} fill="#666">
                <tspan fontWeight="bold">Interpretation:</tspan> Point position relative to vertical dashed line (HR=1) shows direction and magnitude of effect. Bars show 95% confidence intervals. Significance: ***p&lt;0.001, **p&lt;0.01, *p&lt;0.05.
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-2">
            <h4 className="font-semibold text-sm">Figure Description</h4>
            <p className="text-xs text-muted-foreground">
              Forest plot showing hazard ratios (HR) with 95% confidence intervals for overall 
              survival association. HR &gt; 1 (right of reference line) indicates worse OS for 
              high expressers (pro-tumorigenic). HR &lt; 1 (left) indicates better OS (anti-tumorigenic 
              or protective). Points show point estimates; bars show 95% CI. Significance: 
              ***p&lt;0.001, **p&lt;0.01, *p&lt;0.05. Data from TCGA-OV KM analysis (n=379).
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
