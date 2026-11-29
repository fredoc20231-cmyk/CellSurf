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
  C2SPDefinition,
  CancerCellLineSurfaceome,
} from "@/components/visualizations";
import { BarChart3, Download, FileDown, Image, Search } from "lucide-react";
import { SearchResponse } from "@shared/api";
import { Input } from "@/components/ui/input";

export default function Visualizations() {
  const [exportFormat, setExportFormat] = useState<"png" | "svg">("png");
  const [searchQuery, setSearchQuery] = useState("");
  const [analysisMode, setAnalysisMode] = useState<"pan-cancer" | "search-results">("pan-cancer");

  const { data, isLoading } = useQuery({
    queryKey: ["targets-visualizations", searchQuery, analysisMode],
    queryFn: async () => {
      const params = new URLSearchParams({
        query: searchQuery || "",
        page: "1",
        limit: "100",
        sortBy: "priority",
        sortOrder: "desc",
      });
      const res = await fetch(`/api/targets/search?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch targets");
      return res.json() as Promise<SearchResponse>;
    },
  });

  const targets = data?.targets || [];
  const displayTargets = searchQuery && analysisMode === "search-results" ? targets : data?.targets || [];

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

            {/* Search & Analysis Mode */}
            <div className="space-y-4 mb-6">
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Filter Visualizations by Protein
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search gene name or protein (e.g., MUC16, IL1RAP)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  {searchQuery && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSearchQuery("");
                        setAnalysisMode("pan-cancer");
                      }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {/* Visualization Mode Toggle */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Visualization Context
                </label>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={analysisMode === "pan-cancer" ? "default" : "outline"}
                    onClick={() => {
                      setAnalysisMode("pan-cancer");
                      setSearchQuery("");
                    }}
                  >
                    Pan-Cancer Analysis
                  </Button>
                  <Button
                    size="sm"
                    variant={
                      analysisMode === "search-results" && searchQuery
                        ? "default"
                        : "outline"
                    }
                    onClick={() => {
                      setAnalysisMode("search-results");
                    }}
                    disabled={!searchQuery}
                  >
                    Searched Proteins ({targets.length})
                  </Button>
                </div>
              </div>
            </div>

            {/* Export Controls */}
            <div className="flex items-center gap-3 border-t pt-4">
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
                {analysisMode === "search-results" && searchQuery
                  ? `Showing ${targets.length} searched proteins`
                  : "Pan-cancer view (all 41 verified proteins)"}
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
                {/* Context Indicator */}
                {searchQuery && analysisMode === "search-results" && (
                  <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
                    <CardContent className="pt-6">
                      <p className="text-sm text-blue-900 dark:text-blue-200">
                        📊 <strong>Filtered View:</strong> Showing visualizations for {targets.length} searched protein{targets.length !== 1 ? "s" : ""}: {targets.slice(0, 5).map(t => t.gene).join(", ")}{targets.length > 5 ? "..." : ""}
                      </p>
                    </CardContent>
                  </Card>
                )}

                <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
                  <CardContent className="pt-6">
                    <p className="text-sm text-amber-900 dark:text-amber-200">
                      <strong>Not for publication yet:</strong> the Volcano Plot, Survival Forest Plot, C2SP panels, and
                      Cell Line Surfaceome panels are illustrative. Their values are not derived from TCGA-OV, survival, or
                      cell-line datasets.
                    </p>
                  </CardContent>
                </Card>

                {/* Priority Matrix */}
                <div>
                  <PriorityMatrix targets={displayTargets} showExport={true} />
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
                  <TissueHeatmap targets={displayTargets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      Median gene-level TPM from GTEx v8 for the top-priority targets, displayed as log2(TPM+1) across eight
                      normal tissues. Color intensity indicates expression level (dark blue=high, white=absent). Tumor
                      expression is not shown. Suitable for: Main results, Supplementary data, Methods validation.
                    </p>
                  </div>
                </div>

                {/* Survival Forest Plot */}
                <div>
                  <ForestPlot targets={displayTargets} showExport={true} />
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
                  <VolcanoPlot targets={displayTargets} showExport={true} />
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

                {/* C2SP Definition Figure */}
                <div>
                  <C2SPDefinition targets={displayTargets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      This four-panel figure shows the Cancer Surfaceome Atlas (C2SA) methodology for identifying cancer cell surface proteins.
                      Panel A visualizes the surfaceome definition (surface vs non-surface proteins). Panel B shows the training set composition
                      across 9 subcellular location categories. Panel C displays model performance via ROC curve with FPR cutoffs. Panel D shows
                      SURFY score distributions. Suitable for: Methods section, Supplementary figures, Genomics papers.
                    </p>
                  </div>
                </div>

                {/* Cancer Cell Line Surfaceome Figure */}
                <div>
                  <CancerCellLineSurfaceome targets={displayTargets} showExport={true} />
                  <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded text-xs space-y-2">
                    <h4 className="font-semibold">Publication Tips:</h4>
                    <p>
                      Six-panel comprehensive figure analyzing surfaceome expression patterns across 610 cancer cell lines. Panel A shows
                      diversity distribution by cell line. Panel B displays tissue-type stratification. Panel C visualizes size-diversity correlation.
                      Panel D shows expression level distributions. Panel E highlights PD-L1 expression patterns. Panel F presents gene frequency
                      with functional classification. Suitable for: Main results, Cancer biology studies, Immunotherapy target discovery.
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
                <div className="grid gap-4 md:grid-cols-4">
                  <div>
                    <p className="text-2xl font-bold text-primary">{displayTargets.length}</p>
                    <p className="text-sm text-muted-foreground">
                      {analysisMode === "search-results" && searchQuery ? "Searched Targets" : "All Targets"}
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-primary">6</p>
                    <p className="text-sm text-muted-foreground">Figure Types</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-primary">2x</p>
                    <p className="text-sm text-muted-foreground">Export Resolution</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-primary">{analysisMode === "search-results" && searchQuery ? "Dynamic" : "Static"}</p>
                    <p className="text-sm text-muted-foreground">Chart Updates</p>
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
                  <h4 className="font-semibold text-foreground mb-1">Expression Data (computed)</h4>
                  <p>
                    GTEx v8 median gene-level TPM (54 normal tissues, GENCODE v26) retrieved from the GTEx Portal API.
                    Heatmap values are log2(TPM+1). Tissue specificity is Yanai's tau computed from linear median TPM.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Differential Expression (not yet computed)</h4>
                  <p>
                    The volcano plot is illustrative. No TCGA-OV differential expression analysis has been run in this release.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Survival Analysis (not yet computed)</h4>
                  <p>
                    The forest plot is illustrative. No Kaplan-Meier or Cox analysis has been run in this release.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Priority Scoring</h4>
                  <p>
                    Priority scores are curated values stored in the target database. The scoring formula is not yet documented or validated.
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
