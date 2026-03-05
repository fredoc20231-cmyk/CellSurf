import { useParams, useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useTargetDetail } from "@/hooks/useTargetDetail";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ExternalLink } from "lucide-react";

export default function TargetDetail() {
  const { geneId } = useParams<{ geneId: string }>();
  const navigate = useNavigate();
  const { data: response, isLoading, error } = useTargetDetail(geneId);

  if (!geneId) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">No gene ID provided</p>
        </div>
      </Layout>
    );
  }

  const detail = response?.data;
  const target = detail?.target;

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-slate-950">
        {/* Header */}
        <div className="border-b bg-white dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4 py-6">
            <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>

            {isLoading ? (
              <div className="space-y-2">
                <div className="h-8 w-32 animate-pulse rounded bg-muted" />
                <div className="h-4 w-64 animate-pulse rounded bg-muted" />
              </div>
            ) : error || !target ? (
              <p className="text-destructive">Error loading target</p>
            ) : (
              <div>
                <h1 className="text-4xl font-bold">{target.gene}</h1>
                <p className="mt-2 text-muted-foreground">{target.proteinName}</p>
                <div className="mt-4 flex gap-2">
                  <Badge variant="outline">{target.priorityTier} Priority</Badge>
                  <Badge variant="secondary">{target.priorityScore.toFixed(1)}/10</Badge>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : error || !detail ? (
          <div className="mx-auto max-w-6xl px-4 py-8">
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Error Loading Details</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Failed to load target details. Try again.
                </p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
            {/* Overview */}
            <Card>
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p>{detail.target.description}</p>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Protein ID</p>
                    <a
                      href={`https://www.uniprot.org/uniprotkb/${detail.target.proteinId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1"
                    >
                      {detail.target.proteinId}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Data Sources</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {detail.target.sources.map((s) => (
                        <Badge key={s} variant="outline" className="text-xs">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Membrane Evidence</p>
                    <Badge className="mt-1">{detail.target.membraneEvidence}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Expression */}
            <Card>
              <CardHeader>
                <CardTitle>Tissue Expression Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Tau Score</p>
                    <p className="text-2xl font-bold">{(detail.expression.tau ?? 0).toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Fold Change (Ovary)</p>
                    <p className="text-2xl font-bold">{(detail.expression.fcOvary ?? 1).toFixed(2)}x</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Z-Score (Ovary)</p>
                    <p className="text-2xl font-bold">{(detail.expression.zscoreOvary ?? 0).toFixed(2)}</p>
                  </div>
                </div>

                <div className="space-y-2 mt-4">
                  {detail.expression.tissues.map((t) => (
                    <div key={t.tissue}>
                      <div className="flex justify-between text-sm mb-1">
                        <span>{t.tissue}</span>
                        <span className="text-xs text-muted-foreground">{t.value.toFixed(2)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-red-500"
                          style={{ width: `${Math.min((t.value / 10) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* TCGA */}
            <Card>
              <CardHeader>
                <CardTitle>Cancer Differential Expression (TCGA)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Log2 FC</p>
                    <p className="text-2xl font-bold">{detail.tcga.log2FC.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">P-value</p>
                    <p className="text-sm font-mono">{detail.tcga.pvalue.toExponential(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Adj. P-value</p>
                    <p className="text-sm font-mono">{detail.tcga.padj.toExponential(2)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Relevance</p>
                    <Badge className="mt-1">{detail.tcga.cancerRelevance}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Drug Info */}
            <Card>
              <CardHeader>
                <CardTitle>Drug Repurposing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Druggability</p>
                    <p className="text-2xl font-bold">{(detail.drugs.drugscore * 100).toFixed(0)}%</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Known Drugs</p>
                    <p className="text-2xl font-bold">{detail.drugs.numDrugs}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">Clinical Phase</p>
                    <Badge className="mt-1">{detail.drugs.clinicalPhase}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cell Types */}
            <Card>
              <CardHeader>
                <CardTitle>Cell Type Specificity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {detail.cellTypes.map((ct) => (
                    <div key={ct.cellType} className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <p className="font-semibold text-sm">{ct.cellType}</p>
                        <p className="text-xs text-muted-foreground">{ct.markerConfidence}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{(ct.specificityScore * 100).toFixed(0)}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Functional */}
            <Card>
              <CardHeader>
                <CardTitle>Functional Annotation</CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">Protein Families</p>
                  <div className="flex flex-wrap gap-2">
                    {detail.functional.proteinFamilies.map((f) => (
                      <Badge key={f.family} variant="secondary">
                        {f.family}
                      </Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
