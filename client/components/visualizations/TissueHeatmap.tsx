import { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ExportButton } from "./ExportButton";
import { Target } from "@shared/api";
import gtex from "@/data/gtex-v8-curated.json";

interface TissueHeatmapProps {
  targets: Target[];
  showExport?: boolean;
}

const TISSUES: { label: string; gtexId: string }[] = [
  { label: "Ovary", gtexId: "Ovary" },
  { label: "Fallopian Tube", gtexId: "Fallopian_Tube" },
  { label: "Uterus", gtexId: "Uterus" },
  { label: "Breast", gtexId: "Breast_Mammary_Tissue" },
  { label: "Colon", gtexId: "Colon_Transverse" },
  { label: "Liver", gtexId: "Liver" },
  { label: "Lung", gtexId: "Lung" },
  { label: "Kidney", gtexId: "Kidney_Cortex" },
];

const MAX_ROWS = 15;

const getColor = (value: number | null) => {
  if (value === null) return "#ffffff";
  if (value > 7) return "#1e40af";
  if (value > 3) return "#3b82f6";
  if (value > 1) return "#93c5fd";
  return "#f3f4f6";
};

const geneTpm = gtex.genes as Record<string, Record<string, number | null>>;

const toLog2 = (tpm: number | null | undefined) =>
  typeof tpm === "number" ? Math.log2(tpm + 1) : null;

export function TissueHeatmap({ targets, showExport = true }: TissueHeatmapProps) {
  const ref = useRef<HTMLDivElement>(null);

  const rows = targets.slice(0, MAX_ROWS);
  const cellSize = 50;
  const padding = 150;
  const width = padding + TISSUES.length * cellSize + 50;
  const legendTop = padding + rows.length * cellSize + 25;
  const height = legendTop + 150;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Normal-Tissue Expression of Surface Targets (GTEx v8)</CardTitle>
          {showExport && <ExportButton filename="tissue-expression-heatmap" elementRef={ref} />}
        </div>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="bg-white p-8 overflow-x-auto">
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="mx-auto">
            {TISSUES.map((tissue, i) => (
              <text
                key={`tissue-${tissue.label}`}
                x={padding + i * cellSize + cellSize / 2}
                y={padding - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="500"
                transform={`rotate(-45 ${padding + i * cellSize + cellSize / 2} ${padding - 10})`}
              >
                {tissue.label}
              </text>
            ))}

            {rows.map((target, geneIdx) => (
              <text
                key={`gene-${target.id}-${geneIdx}`}
                x={padding - 10}
                y={padding + geneIdx * cellSize + cellSize / 2 + 4}
                textAnchor="end"
                fontSize="10"
                fontWeight="500"
              >
                {target.gene}
              </text>
            ))}

            {rows.map((target, geneIdx) =>
              TISSUES.map((tissue, tissueIdx) => {
                const value = toLog2(geneTpm[target.gene]?.[tissue.gtexId]);
                const x = padding + tissueIdx * cellSize;
                const y = padding + geneIdx * cellSize;

                return (
                  <g key={`cell-${target.id}-${geneIdx}-${tissueIdx}`}>
                    <rect x={x} y={y} width={cellSize} height={cellSize} fill={getColor(value)} stroke="#e5e7eb" strokeWidth="1" />
                    <text
                      x={x + cellSize / 2}
                      y={y + cellSize / 2 + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fill={value !== null && value > 3 ? "white" : "#374151"}
                      fontWeight="500"
                    >
                      {value === null ? "n/a" : value.toFixed(1)}
                    </text>
                  </g>
                );
              })
            )}

            <g>
              <rect x={padding - 20} y={legendTop} width={TISSUES.length * cellSize + 100} height={120} fill="white" stroke="#999" strokeWidth="2" rx="6" />
              <text x={padding} y={legendTop + 30} fontSize="14" fontWeight="bold">
                Expression Level (log₂(TPM+1)):
              </text>
              {[
                { label: "High (>7)", color: "#1e40af" },
                { label: "Medium (3-7)", color: "#3b82f6" },
                { label: "Low (1-3)", color: "#93c5fd" },
                { label: "Absent (<1)", color: "#f3f4f6" },
              ].map((item, i) => (
                <g key={item.label}>
                  <rect x={padding + i * 120} y={legendTop + 50} width="18" height="18" fill={item.color} stroke="#999" strokeWidth="1" />
                  <text x={padding + i * 120 + 25} y={legendTop + 63} fontSize="12" fontWeight="500">
                    {item.label}
                  </text>
                </g>
              ))}
              <text x={padding} y={legendTop + 95} fontSize="11" fill="#666">
                Rows: top {MAX_ROWS} targets by priority score. Values: GTEx v8 median TPM (normal tissue), log₂(TPM+1). n/a = gene not in GTEx annotation.
              </text>
            </g>
          </svg>

          <div className="mt-6 space-y-2">
            <h4 className="font-semibold text-sm">Figure Description</h4>
            <p className="text-xs text-muted-foreground">
              Median normal-tissue expression from GTEx v8 for the top-priority targets, shown for gynecologic and
              comparison tissues. Values are log₂(TPM+1) of GTEx median gene-level TPM. This panel shows normal tissue
              only; tumor expression is not represented.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
