import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingUp, Target, Zap, Image } from "lucide-react";
import { SearchResponse } from "@shared/api";
import { ForestPlot, VolcanoPlot } from "@/components/visualizations";

export default function Analysis() {
  const navigate = useNavigate();
  const [analysisType, setAnalysisType] = useState<"expression" | "druggability" | "cancer">("expression");

  const { data, isLoading } = useQuery({
    queryKey: ["targets-analysis"],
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

  // Calculate statistics
  const stats = {
    total: targets.length,
    premium: targets.filter(t => t.priorityTier === "Premium").length,
    highPriority: targets.filter(t => t.priorityTier === "High").length,
    avgScore: targets.length > 0 ? (targets.reduce((sum, t) => sum + t.priorityScore, 0) / targets.length).toFixed(1) : "0",
    veryHigh: targets.filter(t => t.membraneEvidence === "Very High").length,
  };

  const topTargets = [...targets].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 5);

  const getPriorityColor = (tier: string) => {
    switch (tier) {
      case "Premium":
        return "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200";
      case "High":
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200";
      case "Medium":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-950 dark:text-gray-200";
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-slate-950">
        {/* Header */}
        <div className="border-b bg-white dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4 py-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="rounded-lg bg-cyan-100 p-2 dark:bg-cyan-950">
                <BarChart3 className="h-6 w-6 text-cyan-600 dark:text-cyan-300" />
              </div>
              <h1 className="text-3xl font-bold">Analytics & Insights</h1>
            </div>
            <p className="text-muted-foreground">
              Advanced analysis of cell surface targets including expression patterns, druggability, and cancer relevance
            </p>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="border-b px-4 py-8">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-xl font-bold mb-4">Overview</h2>
            {isLoading ? (
              <div className="grid gap-4 md:grid-cols-5">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-24 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-5">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-primary">{stats.total}</div>
                      <p className="text-xs text-muted-foreground mt-2">Total Targets</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-600">{stats.premium}</div>
                      <p className="text-xs text-muted-foreground mt-2">Premium Priority</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">{stats.highPriority}</div>
                      <p className="text-xs text-muted-foreground mt-2">High Priority</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600">{stats.veryHigh}</div>
                      <p className="text-xs text-muted-foreground mt-2">Very High Evidence</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold">{stats.avgScore}</div>
                      <p className="text-xs text-muted-foreground mt-2">Avg Priority Score</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {/* Analysis Type Selection */}
        <div className="border-b px-4 py-6">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-xl font-bold mb-4">Analysis Type</h2>
            <div className="flex flex-wrap gap-3">
              <Button
                variant={analysisType === "expression" ? "default" : "outline"}
                onClick={() => setAnalysisType("expression")}
              >
                <TrendingUp className="mr-2 h-4 w-4" />
                Expression Analysis
              </Button>
              <Button
                variant={analysisType === "druggability" ? "default" : "outline"}
                onClick={() => setAnalysisType("druggability")}
              >
                <Zap className="mr-2 h-4 w-4" />
                Druggability Score
              </Button>
              <Button
                variant={analysisType === "cancer" ? "default" : "outline"}
                onClick={() => setAnalysisType("cancer")}
              >
                <Target className="mr-2 h-4 w-4" />
                Cancer Relevance
              </Button>
            </div>
          </div>
        </div>

        {/* Top Targets */}
        <div className="px-4 py-8">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-xl font-bold mb-4">
              {analysisType === "expression" && "Top Targets by Expression"}
              {analysisType === "druggability" && "Most Druggable Targets"}
              {analysisType === "cancer" && "Cancer-Relevant Targets"}
            </h2>

            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-20 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {topTargets.map((target, idx) => (
                  <Card
                    key={target.id}
                    className="cursor-pointer transition-all hover:shadow-lg hover:border-primary p-4"
                    onClick={() => navigate(`/targets/${target.gene}`)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex-shrink-0">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                          {idx + 1}
                        </div>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-lg text-primary">{target.gene}</h3>
                        <p className="text-sm text-muted-foreground">{target.proteinName}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={getPriorityColor(target.priorityTier)}>
                          {target.priorityTier}
                        </Badge>
                        <div className="text-right">
                          <div className="text-2xl font-bold">{target.priorityScore.toFixed(1)}</div>
                          <p className="text-xs text-muted-foreground">Score</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Insights Section */}
        <div className="border-t bg-slate-50 dark:bg-slate-900 px-4 py-8">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-xl font-bold mb-4">Key Insights</h2>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Expression Patterns</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {stats.veryHigh} targets show very high membrane evidence, indicating strong cell surface localization.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Priority Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {stats.premium} premium and {stats.highPriority} high priority targets identified. Average score: {stats.avgScore}/10.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Focus on premium priority targets for initial drug development efforts.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Publication-Quality Interactive Visualizations */}
        <div className="border-t px-4 py-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2 mb-2">
                <Image className="h-5 w-5" />
                Publication-Quality Visualizations
              </h2>
              <p className="text-sm text-muted-foreground">
                Interactive, high-resolution figures with export capabilities (PNG, SVG). Download figures for presentations, publications, and reports.
              </p>
            </div>

            {isLoading ? (
              <div className="space-y-6">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="h-96 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <ForestPlot targets={targets} showExport={true} />
                </div>
                <div>
                  <VolcanoPlot targets={targets} showExport={true} />
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      More Visualizations Available
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Visit the Visualizations page for additional publication-quality figures including priority matrix,
                      tissue expression heatmap, and pan-cancer analysis.
                    </p>
                    <Button
                      onClick={() => navigate("/visualizations")}
                      className="gap-2"
                    >
                      <BarChart3 className="h-4 w-4" />
                      View All Visualizations
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
