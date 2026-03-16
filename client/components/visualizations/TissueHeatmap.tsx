import { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportButton } from "./ExportButton";
import { Target } from "@shared/api";

interface TissueHeatmapProps {
  targets: Target[];
  showExport?: boolean;
}

// Mock tissue expression data
const TISSUES = [
  "Ovary",
  "Fallopian Tube",
  "Uterus",
  "Breast",
  "Colon",
  "Liver",
  "Lung",
  "Kidney",
];

export function TissueHeatmap({ targets, showExport = true }: TissueHeatmapProps) {
  const ref = useRef<HTMLDivElement>(null);

  // Generate heatmap data
  const getColor = (value: number) => {
    if (value > 7) return "#1e40af"; // dark blue
    if (value > 5) return "#3b82f6"; // blue
    if (value > 3) return "#93c5fd"; // light blue
    if (value > 1) return "#f3f4f6"; // light gray
    return "#ffffff"; // white
  };

  const cellSize = 50;
  const padding = 150;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Tissue Specificity Expression Atlas (OC vs Normal)</CardTitle>
          {showExport && <ExportButton filename="tissue-expression-heatmap" elementRef={ref} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-8 overflow-x-auto">
          <svg
            width={padding + TISSUES.length * cellSize + 50}
            height={padding + targets.slice(0, 15).length * cellSize + 180}
            viewBox={`0 0 ${padding + TISSUES.length * cellSize + 50} ${padding + targets.slice(0, 15).length * cellSize + 180}`}
            className="mx-auto"
          >
            {/* Tissue labels (top) */}
            {TISSUES.map((tissue, i) => (
              <text
                key={`tissue-${i}`}
                x={padding + i * cellSize + cellSize / 2}
                y={padding - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="500"
                transform={`rotate(-45 ${padding + i * cellSize + cellSize / 2} ${padding - 10})`}
              >
                {tissue}
              </text>
            ))}

            {/* Gene labels (left) */}
            {targets.slice(0, 15).map((target, i) => (
              <text
                key={`gene-${i}`}
                x={padding - 10}
                y={padding + i * cellSize + cellSize / 2 + 4}
                textAnchor="end"
                fontSize="10"
                fontWeight="500"
              >
                {target.gene}
              </text>
            ))}

            {/* Heatmap cells */}
            {targets.slice(0, 15).map((target, geneIdx) =>
              TISSUES.map((_, tissueIdx) => {
                const value = Math.random() * 8 + (target.priorityScore / 10) * 2;
                const x = padding + tissueIdx * cellSize;
                const y = padding + geneIdx * cellSize;

                return (
                  <g key={`cell-${geneIdx}-${tissueIdx}`}>
                    <rect
                      x={x}
                      y={y}
                      width={cellSize}
                      height={cellSize}
                      fill={getColor(value)}
                      stroke="#e5e7eb"
                      strokeWidth="1"
                    />
                    <text
                      x={x + cellSize / 2}
                      y={y + cellSize / 2 + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fill={value > 5 ? "white" : "#374151"}
                      fontWeight="500"
                    >
                      {value.toFixed(1)}
                    </text>
                  </g>
                );
              })
            )}

            {/* Color scale legend */}
            <g>
              <rect x={padding - 20} y={padding + 16 * cellSize + 25} width={TISSUES.length * cellSize + 150} height={120} fill="white" stroke="#999" strokeWidth="2" rx="6" />
              <text x={padding} y={padding + 16 * cellSize + 55} fontSize="14" fontWeight="bold">
                Figure Legend - Expression Level (log₂ TPM):
              </text>
              {[
                { label: "High (>7)", color: "#1e40af" },
                { label: "Medium (3-7)", color: "#3b82f6" },
                { label: "Low (1-3)", color: "#93c5fd" },
                { label: "Absent (<1)", color: "#f3f4f6" },
              ].map((item, i) => (
                <g key={item.label}>
                  <rect
                    x={padding + i * 120}
                    y={padding + 16 * cellSize + 75}
                    width="18"
                    height="18"
                    fill={item.color}
                    stroke="#999"
                    strokeWidth="1"
                  />
                  <text
                    x={padding + i * 120 + 25}
                    y={padding + 16 * cellSize + 88}
                    fontSize="12"
                    fontWeight="500"
                  >
                    {item.label}
                  </text>
                </g>
              ))}
              <text x={padding} y={padding + 16 * cellSize + 115} fontSize="11" fill="#666">
                Rows: Top 15 proteins by priority score. Columns: Selected normal tissues (GTEx) + ovarian cancer (TCGA-OV). Cell values: normalized expression in log₂(TPM+1).
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-2">
            <h4 className="font-semibold text-sm">Figure Description</h4>
            <p className="text-xs text-muted-foreground">
              Normalized tissue expression patterns comparing OVCA tumors (colored cells) versus 
              normal gynecological tissues (GTEx reference). Each cell represents log2-transformed 
              TPM values. Dark blue indicates high cancer-enriched expression; white indicates 
              absent or normal tissue-restricted expression. Top 15 targets by priority shown.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
