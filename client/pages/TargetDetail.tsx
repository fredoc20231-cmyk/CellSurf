import { memo, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useTargetDetail } from "@/hooks/useTargetDetail";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ExternalLink, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function TargetDetail() {
  const { geneId } = useParams<{ geneId: string }>();
  const navigate = useNavigate();
  const { data: response, isLoading, error } = useTargetDetail(geneId);

  if (!geneId) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-muted-foreground">Gene ID not provided</p>
          </div>
        </div>
      </Layout>
    );
  }

  const detail = response?.data;
  const target = detail?.target;

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="border-b bg-card">
          <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="mb-4 gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-4 w-64" />
              </div>
            ) : error || !target ? (
              <div className="flex gap-3 rounded-lg border border-destructive bg-destructive/10 p-4">
                <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-destructive">Target Not Found</h3>
                  <p className="text-sm text-destructive/80">
                    Could not load details for {geneId}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h1 className="text-4xl font-bold">{target.gene}</h1>
                    <p className="mt-2 text-muted-foreground">{target.proteinName}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge className={cn(
                      "text-base px-3 py-1",
                      target.priorityTier === "Premium"
                        ? "bg-purple-100 text-purple-900"
                        : target.priorityTier === "High"
                          ? "bg-blue-100 text-blue-900"
                          : "bg-amber-100 text-amber-900"
                    )}>
                      {target.priorityTier} Priority
                    </Badge>
                    <Badge variant="secondary">{target.priorityScore.toFixed(1)}/10</Badge>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Main Content */}
        {isLoading ? (
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-40" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error || !detail ? (
          <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Error Loading Details</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  There was an error loading the target details. Please try again.
                </p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 md:px-6">
            {/* Overview Card */}
            <Card>
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground mb-1">Description</h4>
                  <p>{detail.target.description}</p>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      Protein ID
                    </h4>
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
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      Data Sources
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {detail.target.sources.map((source) => (
                        <Badge key={source} variant="outline" className="text-xs">
                          {source}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      Membrane Evidence
                    </h4>
                    <Badge className="bg-emerald-100 text-emerald-900">
                      {detail.target.membraneEvidence}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Expression Data */}
            <Card>
              <CardHeader>
                <CardTitle>Tissue Expression Profile</CardTitle>
                <CardDescription>
                  Expression levels across major tissues (log2 normalized)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-2">
                        Tau Score (Specificity)
                      </h4>
                      <div className="text-3xl font-bold">
                        {(detail.expression.tau ?? 0).toFixed(2)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        0 = ubiquitous, 1 = tissue-specific
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-2">
                        Fold Change (Ovary)
                      </h4>
                      <div className="text-3xl font-bold">
                        {(detail.expression.fcOvary ?? 1).toFixed(2)}x
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        vs median other tissues
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-2">
                        Z-Score (Ovary)
                      </h4>
                      <div className="text-3xl font-bold">
                        {(detail.expression.zscoreOvary ?? 0).toFixed(2)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Standard deviations from mean
                      </p>
                    </div>
                  </div>

                  {/* Tissue Expression Bar Chart */}
                  <div className="mt-6 space-y-3">
                    <h4 className="font-semibold text-sm text-muted-foreground">
                      Expression by Tissue
                    </h4>
                    {detail.expression.tissues.map((tissue) => (
                      <div key={tissue.tissue}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium">{tissue.tissue}</span>
                          <span className="text-xs text-muted-foreground">
                            {tissue.value.toFixed(2)}
                          </span>
                        </div>
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-red-500"
                            style={{
                              width: `${Math.min((tissue.value / 10) * 100, 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cancer Data (TCGA) */}
            <Card>
              <CardHeader>
                <CardTitle>Cancer Differential Expression (TCGA)</CardTitle>
                <CardDescription>Ovarian cancer vs normal tissue comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-4">
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      Log2 Fold Change
                    </h4>
                    <div className="text-2xl font-bold">{detail.tcga.log2FC.toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {detail.tcga.log2FC > 0 ? "Upregulated" : "Downregulated"} in cancer
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      P-value
                    </h4>
                    <div className="font-mono text-sm">{detail.tcga.pvalue.toExponential(2)}</div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      Adjusted P-value
                    </h4>
                    <div className="font-mono text-sm">{detail.tcga.padj.toExponential(2)}</div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                      Cancer Relevance
                    </h4>
                    <Badge
                      className={cn(
                        detail.tcga.cancerRelevance === "High"
                          ? "bg-red-100 text-red-900"
                          : detail.tcga.cancerRelevance === "Medium"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-gray-100 text-gray-900"
                      )}
                    >
                      {detail.tcga.cancerRelevance}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Drug Repurposing */}
            <Card>
              <CardHeader>
                <CardTitle>Drug Repurposing Analysis</CardTitle>
                <CardDescription>
                  Known drugs and compounds targeting this protein
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                        Druggability Score
                      </h4>
                      <div className="text-3xl font-bold">
                        {(detail.drugs.drugscore * 100).toFixed(0)}%
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                        Known Drugs
                      </h4>
                      <div className="text-3xl font-bold">{detail.drugs.numDrugs}</div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-1">
                        Clinical Phase
                      </h4>
                      <Badge className="bg-blue-100 text-blue-900">
                        {detail.drugs.clinicalPhase}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-2">
                      Data Sources
                    </h4>
                    <div className="flex flex-wrap gap-1">
                      {detail.drugs.sources.map((source) => (
                        <Badge key={source} variant="outline" className="text-xs">
                          {source}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cell Type Specificity */}
            <Card>
              <CardHeader>
                <CardTitle>Cell Type Specificity</CardTitle>
                <CardDescription>Primary cell types where this target is expressed</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {detail.cellTypes.length > 0 ? (
                    detail.cellTypes.map((cellType) => (
                      <div
                        key={cellType.cellType}
                        className="flex items-center justify-between rounded-lg border p-3"
                      >
                        <div>
                          <h4 className="font-semibold">{cellType.cellType}</h4>
                          <p className="text-sm text-muted-foreground">
                            Confidence: {cellType.markerConfidence}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold">
                            {(cellType.specificityScore * 100).toFixed(0)}%
                          </div>
                          <div className="h-2 w-24 bg-muted rounded-full overflow-hidden mt-1">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                              style={{ width: `${cellType.specificityScore * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No cell type data available</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Functional Annotation */}
            <Card>
              <CardHeader>
                <CardTitle>Functional Annotation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground mb-3">
                    Protein Families
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {detail.functional.proteinFamilies.map((family) => (
                      <Badge
                        key={family.family}
                        variant="secondary"
                        className="text-xs bg-blue-100 text-blue-900"
                      >
                        {family.family}
                      </Badge>
                    ))}
                  </div>
                </div>

                {detail.functional.keggPathways.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-3">
                      KEGG Pathways
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {detail.functional.keggPathways.length} pathways associated
                    </p>
                  </div>
                )}

                {detail.functional.reactomePathways.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-3">
                      Reactome Pathways
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {detail.functional.reactomePathways.length} pathways associated
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Data Freshness */}
            <Card className="bg-muted/50">
              <CardContent className="pt-6">
                <div className="text-xs text-muted-foreground">
                  <p>
                    Last Updated:{" "}
                    {new Date(detail.metadata.lastUpdated).toLocaleDateString()}
                  </p>
                  <p>Data Freshness: {detail.metadata.dataFreshness}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
