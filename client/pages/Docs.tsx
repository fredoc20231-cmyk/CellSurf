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
          </div>
        </div>
      </div>
    </Layout>
  );
}
