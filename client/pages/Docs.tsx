import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Code, Database, Search, BarChart3, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Docs() {
  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-slate-950">
        {/* Header */}
        <div className="border-b bg-white dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="rounded-lg bg-green-100 p-2 dark:bg-green-950">
                <BookOpen className="h-6 w-6 text-green-600 dark:text-green-300" />
              </div>
              <h1 className="text-3xl font-bold">Documentation</h1>
            </div>
            <p className="text-muted-foreground">
              Comprehensive guides and references for using the CellSurf platform
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="px-4 py-8">
          <div className="mx-auto max-w-6xl space-y-8">
            {/* Getting Started */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Getting Started</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Search className="h-4 w-4" />
                      Search & Browse
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Use the search functionality to find cell surface targets by gene name or protein name. Filter results by priority level.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="h-4 w-4" />
                      Database
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Access comprehensive target data including expression profiles, cancer relevance, and druggability scores.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* Features */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Features</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Multi-Source Data</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Integrated data from UniProt, GTEx, TCGA, and other authoritative bioinformatics databases.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Priority Scoring</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Targets ranked by druggability potential, expression levels, and cancer relevance.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Analytics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      Advanced analysis tools for expression patterns, tissue specificity, and target validation.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* API Documentation */}
            <section>
              <h2 className="text-2xl font-bold mb-4">API Reference</h2>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="h-4 w-4" />
                    REST API Endpoints
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border rounded p-4 bg-slate-50 dark:bg-slate-900 font-mono text-sm space-y-2">
                    <div><span className="text-blue-600">GET</span> /api/targets - List all targets</div>
                    <div><span className="text-green-600">GET</span> /api/targets/search - Search targets</div>
                    <div><span className="text-purple-600">GET</span> /api/targets/:geneId - Get target details</div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Query parameters: query, page, limit, sortBy, sortOrder, minPriority, maxPriority
                  </p>
                </CardContent>
              </Card>
            </section>

            {/* Data Sources */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Data Sources</h2>
              <div className="space-y-2">
                {[
                  { name: "UniProt", desc: "Protein sequence and functional information" },
                  { name: "GTEx Portal", desc: "Tissue-specific expression data" },
                  { name: "TCGA", desc: "Cancer genomics and differential expression" },
                  { name: "HPA", desc: "Human Protein Atlas - antibodies and tissues" },
                ].map((source) => (
                  <Card key={source.name} className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-bold">{source.name}</h3>
                        <p className="text-sm text-muted-foreground">{source.desc}</p>
                      </div>
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </Card>
                ))}
              </div>
            </section>

            {/* Research Figures */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Research Visualizations</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Comprehensive analysis figures from OVCA surface proteome research (33 verified cell surface proteins)
              </p>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Priority Matrix
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F3386db39e7a943c9a90c5e1fd4c8c80e?format=webp&width=400&height=600"
                        alt="Priority Matrix"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Multi-dimensional scoring framework combining log2FC magnitude, surface confidence, druggability, prognostic impact, OSTS score, and tissue specificity.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Tissue Specificity Atlas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F90e5781de05a4abe8f37bd3b1e3227e0?format=webp&width=400&height=600"
                        alt="Tissue Specificity"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Normal tissue expression comparison for top 10 OVCA surface targets showing gynecological enrichment and fallopian tube specificity patterns.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Volcano Plot
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2Fb5bcd04d59074b68b4b2199e5eb086d8?format=webp&width=400&height=600"
                        alt="Differential Expression"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      HGSOC vs normal ovary differential expression analysis. Colored by tier and topology showing highly significant targets (p &lt; 0.001).
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      OSTS Bubble Plot
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F9f866d8b211c459daeefaff924bcbf68?format=webp&width=400&height=600"
                        alt="OSTS Score"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Oncogenic Surface Target Score (OSTS) ranking targets by tissue specificity (Tau) and oncogenic impact (fold-change magnitude).
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Drug Landscape
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F809e38be282c4afbb617ebe3beb5f863?format=webp&width=400&height=600"
                        alt="Drug Landscape"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Therapeutic target landscape organized by drug modality (ADC, CAR-T, mAb, bispecific, SMI) and clinical development stage.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Prognostic Forest Plot
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F4894bac0258245f4951669d5842de75f?format=webp&width=400&height=600"
                        alt="Forest Plot"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Kaplan-Meier overall survival analysis. Hazard ratios and confidence intervals showing prognostic value of each target (TCGA-OV cohort).
                    </p>
                  </CardContent>
                </Card>

                <Card className="md:col-span-2 lg:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Subtype Heatmap
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F5cc93899877a488785405a44ae702f31?format=webp&width=400&height=600"
                        alt="Subtype Heatmap"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      HGSOC molecular subtype expression atlas (Immunoreactive, Mesenchymal, Differentiated, Proliferative) showing subtype-specific target expression patterns.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

            {/* IL Receptor Pan-Cancer Visualizations */}
            <section>
              <h2 className="text-2xl font-bold mb-4">IL Receptor Superfamily - Pan-Cancer Analysis</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Comprehensive 16-cancer analysis of IL-1 family signaling (IL-1, IL-33, IL-36) and IL-18 pathways. 8 verified immunology targets with divergent roles: pro-oncogenic (IL1RAP, IL1RL1, IL1R2, IL1R1) vs anti-tumorigenic (IL18R1, IL18RAP, IL1RL2) vs suppressor (SIGIRR).
              </p>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Pan-Cancer Heatmap
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2Fa76dde5aa877435caaf1ff6b706b904b?format=webp&width=400&height=600"
                        alt="Pan-Cancer Heatmap"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      IL-1 superfamily receptor TPM expression across 16 TCGA cancer types. Shows melanoma high expression context and OC-specific patterns.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      OC vs Pan-Cancer
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F050f568f186042a1bdf26b10870cf51b?format=webp&width=400&height=600"
                        alt="OC vs Pan-Cancer"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Bubble plot showing OC expression enrichment for each IL receptor. Bubble size = number of tumor types with significant prognostic effect.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      OC Survival Forest Plot
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2Fa89dee08bb7244c2a2e2eff3f66131be?format=webp&width=400&height=600"
                        alt="OC Survival"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Kaplan-Meier overall survival for each IL receptor in HGSOC. Red = poor OS (pro-oncogenic), Blue = good OS (anti-tumorigenic).
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      PRECOG Pan-Cancer Score
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F21bb27361bb94fe49a1dbcc90ef4c89d?format=webp&width=400&height=600"
                        alt="PRECOG Score"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      PRECOG z-scores (prognostic effect across 16 cancers). Bubble size = number of significant cancer types.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Receptor Complex Architecture
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F6572bec442d2443993819ac2b50b7b62?format=webp&width=400&height=600"
                        alt="Complex Architecture"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      IL-1 superfamily receptor complexes: IL-1 complex (pro-oncogenic), IL-33/ST2 complex (context-dependent), IL-36 complex (anti-tumor), IL-18 complex (immune activation).
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Therapeutic Landscape
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F9078a3f790714b448c502b8b20613cac?format=webp&width=400&height=600"
                        alt="Drug Landscape"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Drug development stage vs functional classification. Border colors indicate tumor role: red (pro-oncogenic), blue (suppressor), orange (context-dependent).
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      TME Cell-Compartment Expression
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2F696654d1864c41c0a426d3272977c901?format=webp&width=400&height=600"
                        alt="TME Context"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      OC tumor microenvironment cell-type specific expression: IL1RAP on TAMs/CAFs, IL18R1/IL18RAP on NK/T cells, IL1RL1 on ILC2s/Tregs.
                    </p>
                  </CardContent>
                </Card>

                <Card className="md:col-span-2 lg:col-span-1">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      IL-OSTS Summary Score
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="aspect-square bg-slate-100 dark:bg-slate-800 rounded flex items-center justify-center mb-4">
                      <img
                        src="https://cdn.builder.io/api/v1/image/assets%2Fda14c32a03704491b9b339da0a35dca5%2Fddec20025ea54d838797e56681867c15?format=webp&width=400&height=600"
                        alt="IL-OSTS Summary"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Comprehensive IL-OSTS ranking (positive = pro-oncogenic, negative = tumor-suppressive). IL1RAP highest oncogenic potential (54.0). SIGIRR protective (-2.85).
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>
          </div>
        </div>
      </div>
    </Layout>
  );
}
