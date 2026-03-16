import { useState } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Download,
  Network,
  Microscope,
  FileDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";

interface StepStatus {
  complete: boolean;
  loading: boolean;
  data: any;
  error: string | null;
}

export default function SurfaceExplorer() {
  const [maxProteins, setMaxProteins] = useState(150);
  const [numClusters, setNumClusters] = useState(8);
  const [selectedClusters, setSelectedClusters] = useState<number[]>([]);

  const [step1, setStep1] = useState<StepStatus>({
    complete: false,
    loading: false,
    data: null,
    error: null,
  });

  const [step2, setStep2] = useState<StepStatus>({
    complete: false,
    loading: false,
    data: null,
    error: null,
  });

  const [step3, setStep3] = useState<StepStatus>({
    complete: false,
    loading: false,
    data: null,
    error: null,
  });

  // Step 1: Download Surface Proteins
  const handleDownload = async () => {
    setStep1({ ...step1, loading: true, error: null });
    try {
      const response = await fetch("/api/surface-explorer/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ maxProteins }),
      });

      if (!response.ok) throw new Error("Download failed");

      const result = await response.json();
      setStep1({
        complete: true,
        loading: false,
        data: result.proteins,
        error: null,
      });

      // Auto-select default clusters for step 2
      setSelectedClusters([]);
    } catch (err) {
      setStep1({
        complete: false,
        loading: false,
        data: null,
        error: String(err),
      });
    }
  };

  // Step 2: Cluster Proteins
  const handleCluster = async () => {
    if (!step1.data) {
      setStep2({
        complete: false,
        loading: false,
        data: null,
        error: "Please download proteins first",
      });
      return;
    }

    setStep2({ ...step2, loading: true, error: null });
    try {
      const response = await fetch("/api/surface-explorer/cluster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proteins: step1.data,
          numClusters,
        }),
      });

      if (!response.ok) throw new Error("Clustering failed");

      const result = await response.json();
      setStep2({
        complete: true,
        loading: false,
        data: result,
        error: null,
      });

      // Set default selected clusters
      const clusterIds = Array.from(
        { length: Math.min(3, numClusters) },
        (_, i) => i
      );
      setSelectedClusters(clusterIds);
    } catch (err) {
      setStep2({
        complete: false,
        loading: false,
        data: null,
        error: String(err),
      });
    }
  };

  // Step 3: Analyze Selected Clusters
  const handleAnalyze = async () => {
    if (!step2.data || selectedClusters.length === 0) {
      setStep3({
        complete: false,
        loading: false,
        data: null,
        error: "Please select at least one cluster",
      });
      return;
    }

    setStep3({ ...step3, loading: true, error: null });
    try {
      const response = await fetch("/api/surface-explorer/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clusteredProteins: step2.data.clusteredProteins,
          selectedClusterIds: selectedClusters,
        }),
      });

      if (!response.ok) throw new Error("Analysis failed");

      const result = await response.json();
      setStep3({
        complete: true,
        loading: false,
        data: result,
        error: null,
      });
    } catch (err) {
      setStep3({
        complete: false,
        loading: false,
        data: null,
        error: String(err),
      });
    }
  };

  // Step 4: Export Results
  const handleExport = async () => {
    if (!step3.data) {
      alert("Please complete analysis first");
      return;
    }

    try {
      const response = await fetch("/api/surface-explorer/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedProteins: step3.data.selectedProteins,
          exportFormat: "csv",
        }),
      });

      if (!response.ok) throw new Error("Export failed");

      const result = await response.json();

      // Download CSV file
      const blob = new Blob([result.csv], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `surface-proteins-analysis-${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
    } catch (err) {
      alert(`Export error: ${err}`);
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-950 dark:to-slate-900">
        {/* Header */}
        <div className="border-b bg-white dark:bg-slate-900 shadow-sm">
          <div className="mx-auto max-w-7xl px-4 py-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="rounded-lg bg-blue-100 dark:bg-blue-950 p-3">
                <Network className="h-6 w-6 text-blue-600 dark:text-blue-300" />
              </div>
              <h1 className="text-4xl font-bold">Surface Protein Explorer</h1>
            </div>
            <p className="text-muted-foreground mb-2">
              4-Step Workflow: Download → Cluster → Analyze → Export
            </p>
            <p className="text-sm text-muted-foreground">
              Download comprehensive surface protein database, perform unsupervised clustering,
              analyze selected clusters, and export results for validation
            </p>
          </div>
        </div>

        {/* Workflow Steps */}
        <div className="mx-auto max-w-7xl px-4 py-8">
          <div className="space-y-8">
            {/* STEP 1: Download */}
            <Step
              stepNum={1}
              title="Download Surface Proteins"
              icon={Download}
              complete={step1.complete}
              loading={step1.loading}
              error={step1.error}
            >
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Maximum Proteins to Download
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={50}
                      max={500}
                      step={50}
                      value={maxProteins}
                      onChange={(e) => setMaxProteins(parseInt(e.target.value))}
                      className="max-w-xs"
                    />
                    <span className="text-sm text-muted-foreground self-center">
                      proteins
                    </span>
                  </div>
                </div>

                <Button
                  onClick={handleDownload}
                  disabled={step1.loading}
                  className="bg-blue-600 hover:bg-blue-700"
                  size="lg"
                >
                  {step1.loading ? "Downloading..." : "Download Proteins"}
                </Button>

                {step1.complete && step1.data && (
                  <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
                      ✓ Downloaded {step1.data.length} surface proteins
                    </p>
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                      Data includes: molecular weight, transmembrane domains, glycosylation sites,
                      expression levels, evolutionary conservation
                    </p>
                  </div>
                )}
              </div>
            </Step>

            {/* STEP 2: Cluster */}
            <Step
              stepNum={2}
              title="Perform Clustering"
              icon={Network}
              complete={step2.complete}
              loading={step2.loading}
              error={step2.error}
              disabled={!step1.complete}
            >
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Number of Clusters
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min={3}
                      max={12}
                      value={numClusters}
                      onChange={(e) => setNumClusters(parseInt(e.target.value))}
                      className="max-w-xs"
                    />
                    <span className="text-sm text-muted-foreground self-center">
                      clusters
                    </span>
                  </div>
                </div>

                <Button
                  onClick={handleCluster}
                  disabled={step2.loading || !step1.complete}
                  className="bg-indigo-600 hover:bg-indigo-700"
                  size="lg"
                >
                  {step2.loading ? "Clustering..." : "Start Clustering"}
                </Button>

                {step2.complete && step2.data && (
                  <div className="mt-4 space-y-3">
                    <div className="p-4 bg-indigo-50 dark:bg-indigo-950 rounded-lg">
                      <p className="text-sm font-medium text-indigo-900 dark:text-indigo-200">
                        ✓ Clustering Complete
                      </p>
                      <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-1">
                        {numClusters} clusters created in {step2.data.iterations} iterations
                        (Inertia: {step2.data.inertia.toFixed(2)})
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <h4 className="text-sm font-semibold mb-2">Cluster Summary</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {step2.data.clusterStats.map((stat: any) => (
                          <div key={stat.clusterId}>
                            <p className="font-medium">
                              Cluster {stat.clusterId}: {stat.size} proteins
                            </p>
                            <p className="text-muted-foreground">
                              Family: {stat.properties.dominantProteinFamily}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Step>

            {/* STEP 3: Analyze */}
            <Step
              stepNum={3}
              title="Analyze Selected Clusters"
              icon={Microscope}
              complete={step3.complete}
              loading={step3.loading}
              error={step3.error}
              disabled={!step2.complete}
            >
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Select Clusters to Analyze
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {Array.from({ length: numClusters }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          if (selectedClusters.includes(i)) {
                            setSelectedClusters(
                              selectedClusters.filter(c => c !== i)
                            );
                          } else {
                            setSelectedClusters([...selectedClusters, i]);
                          }
                        }}
                        disabled={!step2.complete}
                        className={`p-3 rounded-lg font-medium transition ${
                          selectedClusters.includes(i)
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600"
                        }`}
                      >
                        C{i}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Selected: {selectedClusters.length} cluster(s)
                  </p>
                </div>

                <Button
                  onClick={handleAnalyze}
                  disabled={step3.loading || selectedClusters.length === 0 || !step2.complete}
                  className="bg-purple-600 hover:bg-purple-700"
                  size="lg"
                >
                  {step3.loading ? "Analyzing..." : "Analyze Clusters"}
                </Button>

                {step3.complete && step3.data && (
                  <div className="mt-4 space-y-3">
                    <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
                      <p className="text-sm font-medium text-purple-900 dark:text-purple-200">
                        ✓ Analysis Complete
                      </p>
                      <p className="text-xs text-purple-700 dark:text-purple-300 mt-1">
                        {step3.data.selectedProteinCount} proteins analyzed from{" "}
                        {selectedClusters.length} cluster(s)
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <h4 className="text-sm font-semibold mb-2">Analysis Metrics</h4>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="font-medium">Families</p>
                          <p className="text-muted-foreground">
                            {Object.keys(step3.data.metrics.familyDistribution).length} types
                          </p>
                        </div>
                        <div>
                          <p className="font-medium">Avg Molecular Weight</p>
                          <p className="text-muted-foreground">
                            {(step3.data.metrics.avgMolecularWeight / 1000).toFixed(1)} kDa
                          </p>
                        </div>
                        <div>
                          <p className="font-medium">Avg TM Domains</p>
                          <p className="text-muted-foreground">
                            {step3.data.metrics.avgTransmembraneDomains.toFixed(1)}
                          </p>
                        </div>
                        <div>
                          <p className="font-medium">Avg Expression</p>
                          <p className="text-muted-foreground">
                            {step3.data.metrics.avgExpressionLevel.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Step>

            {/* STEP 4: Export */}
            <Step
              stepNum={4}
              title="Export Results"
              icon={FileDown}
              complete={false}
              loading={false}
              error={null}
              disabled={!step3.complete}
            >
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Export your analysis results as CSV for validation and external analysis
                </p>

                <Button
                  onClick={handleExport}
                  disabled={!step3.complete}
                  className="bg-green-600 hover:bg-green-700"
                  size="lg"
                >
                  Download CSV
                </Button>

                {step3.complete && (
                  <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                    <p className="text-sm font-medium text-green-900 dark:text-green-200">
                      Ready to Export
                    </p>
                    <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                      {step3.data?.selectedProteinCount} proteins from {selectedClusters.length}{" "}
                      cluster(s) ready for download
                    </p>
                  </div>
                )}
              </div>
            </Step>
          </div>

          {/* Summary */}
          {step3.complete && (
            <Card className="mt-8 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
              <CardHeader>
                <CardTitle className="text-lg">Workflow Complete</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <strong>Downloaded:</strong> {step1.data?.length} proteins
                </p>
                <p>
                  <strong>Clustered into:</strong> {numClusters} groups
                </p>
                <p>
                  <strong>Selected for analysis:</strong> {selectedClusters.length} cluster(s)
                </p>
                <p>
                  <strong>Proteins analyzed:</strong> {step3.data?.selectedProteinCount} proteins
                </p>
                <p>
                  <strong>Ready to export:</strong> Yes ✓
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </Layout>
  );
}

// Step Component
interface StepProps {
  stepNum: number;
  title: string;
  icon: any;
  complete: boolean;
  loading: boolean;
  error: string | null;
  disabled?: boolean;
  children: React.ReactNode;
}

function Step({
  stepNum,
  title,
  icon: Icon,
  complete,
  loading,
  error,
  disabled = false,
  children,
}: StepProps) {
  return (
    <Card
      className={`transition-all ${
        disabled ? "opacity-60" : ""
      } border-l-4 ${
        complete
          ? "border-l-green-500 bg-green-50/30 dark:bg-green-950/20"
          : "border-l-blue-500"
      }`}
    >
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`rounded-full p-3 ${
                complete
                  ? "bg-green-100 dark:bg-green-900"
                  : loading
                    ? "bg-blue-100 dark:bg-blue-900 animate-pulse"
                    : "bg-slate-100 dark:bg-slate-800"
              }`}
            >
              {complete ? (
                <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-300" />
              ) : loading ? (
                <Clock className="h-6 w-6 text-blue-600 dark:text-blue-300 animate-spin" />
              ) : (
                <Icon className="h-6 w-6 text-slate-600 dark:text-slate-300" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Step {stepNum}</p>
              <CardTitle className="text-xl">{title}</CardTitle>
            </div>
          </div>
          {complete && <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-300" />}
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 flex gap-2 p-3 bg-red-50 dark:bg-red-950 rounded-lg text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {disabled && !error && (
          <div className="mb-4 flex gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded-lg text-sm text-slate-700 dark:text-slate-300">
            <Clock className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>Complete previous step to continue</span>
          </div>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
