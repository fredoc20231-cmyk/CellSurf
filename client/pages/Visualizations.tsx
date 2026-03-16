import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PriorityMatrix,
  TissueHeatmap,
  ForestPlot,
  VolcanoPlot,
} from "@/components/visualizations";
import { BarChart3, Download, FileDown, Image } from "lucide-react";
import { SearchResponse } from "@shared/api";

export default function Visualizations() {
  const [exportFormat, setExportFormat] = useState<"png" | "svg">("png");

  const { data, isLoading } = useQuery({
    queryKey: ["targets-visualizations"],
    queryFn: async () => {
      const params = new URLSearchParams({
        query: "",
        page: "1",
        limit: "50",
        sortBy: "priority",
        sortOrder: "desc",
      });
      const res = await fetch(`/api/targets/search?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch targets");
      return res.json() as Promise<SearchResponse>;
    },
  });

  const targets = data?.targets || [];

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-slate-950">
        {/* Header */}
        <div className="border-b bg-white dark:bg-slate-900">
          <div className="mx-auto max-w-7xl px-4 py-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-950">
                <BarChart3 className="h-6 w-6 text-amber-600 dark:text-amber-300" />
              </div>
              <h1 className="text-3xl font-bold">Publication-Quality Visualizations</h1>
            </div>
            <p className="text-muted-foreground mb-4">
              Interactive, high-resolution figures for research publication and presentation
            </p>

            {/* Export Controls */}
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">Export Format:</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={exportFormat === "png" ? "default" : "outline"}
                  onClick={() => setExportFormat("png")}
                  className="gap-2"
                >
                  <Image className="h-4 w-4" />
                  PNG (Raster)
                </Button>
                <Button
                  size="sm"
                  variant={exportFormat === "svg" ? "default" : "outline"}
                  onClick={() => setExportFormat("svg")}
                  className="gap-2"
                >
                  <FileDown className="h-4 w-4" />
                  SVG (Vector)
                </Button>
              </div>
              <div className="ml-auto text-xs text-muted-foreground">
                Resolution: 2x (publication quality) • PNG for embedding • SVG for editing
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="px-4 py-8">
          <div className="mx-auto max-w-7xl space-y-8">
            {/* Info Card */}
            <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
              <CardContent className="pt-6">
                <h3 className="font-semibold text-sm mb-2">Download Instructions</h3>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>• Click "Export" button on each figure to download</li>
                  <li>• PNG format: High resolution (2x), ready to embed in documents/presentations</li>
                  <li>• SVG format: Editable vector format for customization in Illustrator/Inkscape</li>
                  <li>• All figures include axis labels, legends, and figure descriptions</li>
                  <li>• Use Ctrl/Cmd+S to save browser preview directly</li>
                </ul>
              </CardContent>
            </Card>

            {/* Charts Grid */}
            {isLoading ? (
              <div className="space-y-8">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-96 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : (
              <div className="space-y-8">
                {/* Priority Matrix */}
                <div>
                  <PriorityMatrix targets={targets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      This bubble plot combines tissue specificity (tau score) with oncogenic impact (OSTS score). 
                      The x-axis represents how tissue-restricted the expression is (0=ubiquitous, 1=tissue-restricted). 
                      The y-axis shows overall oncogenic potential combining multiple metrics. Bubble size and color 
                      represent priority tier. Suitable for: Methods section, Results figures, Supplementary figures.
                    </p>
                  </div>
                </div>

                {/* Tissue Expression Heatmap */}
                <div>
                  <TissueHeatmap targets={targets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      Expression heatmap showing normalized log2 TPM values across normal tissues (GTEx) and OVCA tumors. 
                      Color intensity indicates expression level (dark blue=high, white=absent). Useful for demonstrating 
                      tissue-enriched or restricted expression patterns. Include figure legend describing normalization method 
                      and statistical approach. Suitable for: Main results, Supplementary data, Methods validation.
                    </p>
                  </div>
                </div>

                {/* Survival Forest Plot */}
                <div>
                  <ForestPlot targets={targets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      Forest plot showing hazard ratios (HR) with 95% confidence intervals for overall survival. 
                      Red dots/bars = poor OS (HR&gt;1, pro-tumorigenic). Blue dots/bars = good OS (HR&lt;1, anti-tumorigenic). 
                      The vertical dashed line at HR=1 indicates no effect. Point position relative to this line shows magnitude 
                      and direction of effect. Include p-values or significance stars. Suitable for: Main results, Prognostic 
                      signature papers, Cancer biology journals.
                    </p>
                  </div>
                </div>

                {/* Volcano Plot */}
                <div>
                  <VolcanoPlot targets={targets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      Volcano plot shows differential expression analysis: log2 fold-change (x-axis) vs -log10 p-value (y-axis). 
                      Vertical dashed lines show fold-change threshold (typically |log2FC|=1). Horizontal dashed line shows 
                      p-value threshold (p=0.05). Significant targets outside thresholds are highlighted. Shaded regions show 
                      significant upregulation (right) and downregulation (left). Suitable for: DE analysis, Transcriptomics 
                      studies, Multi-omics papers.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Figure Statistics */}
            <Card className="bg-slate-50 dark:bg-slate-900">
              <CardHeader>
                <CardTitle className="text-base">Figure Generation Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-2xl font-bold text-primary">{targets.length}</p>
                    <p className="text-sm text-muted-foreground">Targets Analyzed</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-primary">4</p>
                    <p className="text-sm text-muted-foreground">Figure Types</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-primary">2x</p>
                    <p className="text-sm text-muted-foreground">Export Resolution</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Data Sources */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Data Sources & Methods</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Expression Data</h4>
                  <p>
                    TCGA-OV (n=379 HGSOC samples) and GTEx (tissues). Normalized as log2(TPM+1). 
                    Tissue specificity (tau) calculated as (1 - min_norm_expression) / (max_norm_expression - min_norm_expression).
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Differential Expression</h4>
                  <p>
                    DESeq2 on raw counts. Fold-change derived as log2(tumor TPM / normal TPM). 
                    P-values from Wald test, adjusted via Benjamini-Hochberg (alpha=0.05).
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Survival Analysis</h4>
                  <p>
                    Kaplan-Meier curves stratified by median expression. Hazard ratios from Cox 
                    proportional hazards model. Confidence intervals calculated via bootstrap (1000 iterations).
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Priority Scoring</h4>
                  <p>
                    Multi-dimensional OSTS (Oncogenic Surface Target Score) combining: surface confidence, 
                    druggability, tau (tissue specificity), log2FC magnitude, prognostic HR, and PRECOG z-score.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
