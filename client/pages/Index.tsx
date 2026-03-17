import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, ArrowRight, Zap, Network } from "lucide-react";

// Featured targets - from verified OVCA surfaceome research (33 total proteins)
const TARGETS = [
  { id: 1, gene: "MUC16", name: "CA-125 / Mucin-16", priority: 8.15 },
  { id: 2, gene: "FOLR1", name: "Folate receptor alpha", priority: 7.57 },
  { id: 3, gene: "VTCN1", name: "B7-H4 / VTCN1", priority: 7.40 },
  { id: 4, gene: "WFDC2", name: "HE4 / WFDC2", priority: 7.39 },
  { id: 5, gene: "MSLN", name: "Mesothelin", priority: 7.10 },
  { id: 6, gene: "CD276", name: "B7-H3 / CD276", priority: 7.06 },
  { id: 7, gene: "NECTIN4", name: "Nectin-4 / PVRL4", priority: 6.97 },
  { id: 8, gene: "LRRC15", name: "Leucine-rich repeat 15", priority: 6.89 },
  { id: 9, gene: "TACSTD2", name: "TROP-2", priority: 6.85 },
  { id: 10, gene: "CD274", name: "PD-L1", priority: 6.76 },
  { id: 11, gene: "CDH6", name: "Cadherin-6", priority: 6.71 },
  { id: 12, gene: "SDC1", name: "Syndecan-1 / CD138", priority: 6.69 },
  { id: 13, gene: "AXL", name: "AXL receptor", priority: 6.67 },
  { id: 14, gene: "LY6E", name: "Lymphocyte antigen 6E", priority: 6.64 },
  { id: 15, gene: "EPCAM", name: "Epithelial Cell Adhesion Molecule", priority: 6.56 },
  { id: 16, gene: "CA9", name: "Carbonic anhydrase 9", priority: 6.52 },
  { id: 17, gene: "MET", name: "c-MET receptor", priority: 6.49 },
  { id: 18, gene: "HAVCR1", name: "TIM-1 / HAVCR1", priority: 6.46 },
  { id: 19, gene: "EPHA2", name: "Ephrin type-A receptor 2", priority: 6.44 },
  { id: 20, gene: "GPC3", name: "Glypican-3", priority: 6.42 },
  { id: 21, gene: "CEACAM5", name: "CEA / CEACAM5", priority: 6.41 },
  { id: 22, gene: "ERBB2", name: "HER2 / ERBB2", priority: 6.28 },
  { id: 23, gene: "CLDN3", name: "Claudin-3", priority: 6.21 },
  { id: 24, gene: "ITGA6", name: "Integrin alpha-6", priority: 6.11 },
  { id: 25, gene: "CD44", name: "CD44 antigen", priority: 6.10 },
  { id: 26, gene: "ADAM12", name: "ADAM metallopeptidase 12", priority: 6.04 },
  { id: 27, gene: "FGFR1", name: "Fibroblast growth factor receptor 1", priority: 5.95 },
  { id: 28, gene: "ERBB3", name: "HER3 / ERBB3", priority: 5.90 },
  { id: 29, gene: "CLDN4", name: "Claudin-4", priority: 5.87 },
  { id: 30, gene: "PROM1", name: "Prominin-1 / CD133", priority: 5.51 },
  { id: 31, gene: "FZD10", name: "Frizzled-10", priority: 5.21 },
  { id: 32, gene: "SLC7A5", name: "LAT1 / SLC7A5", priority: 5.15 },
  { id: 33, gene: "SLC34A2", name: "NaPi2b / SLC34A2", priority: 5.14 },
  // IL Receptor Superfamily (Pan-Cancer Immunology)
  { id: 34, gene: "IL1RAP", name: "IL-1 receptor accessory protein", priority: 5.40 },
  { id: 35, gene: "IL1RL1", name: "ST2 / IL-33 receptor", priority: 5.31 },
  { id: 36, gene: "IL1R2", name: "IL-1 receptor type 2 (Decoy)", priority: 5.09 },
  { id: 37, gene: "IL1R1", name: "IL-1 receptor type 1", priority: 3.86 },
  { id: 38, gene: "SIGIRR", name: "IL-1R8 (Negative regulator)", priority: 4.45 },
  { id: 39, gene: "IL18R1", name: "IL-18 receptor alpha", priority: 1.03 },
  { id: 40, gene: "IL18RAP", name: "IL-18 receptor accessory protein", priority: 1.05 },
  { id: 41, gene: "IL1RL2", name: "IL-36 receptor", priority: 1.40 },
];

export default function Index() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<typeof TARGETS>([]);
  const [showResults, setShowResults] = useState(false);

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      setShowResults(false);
      setResults([]);
      return;
    }

    // Instant filtering - no timeout
    const filtered = TARGETS.filter(
      (t) =>
        t.gene.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setResults(filtered);
    setShowResults(true);
  };

  const handleTargetClick = (gene: string) => {
    navigate(`/targets/${gene}`);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setShowResults(false);
    setResults([]);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-white dark:bg-slate-950">
        {/* Hero */}
        <section className="px-4 py-12 md:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 flex justify-center">
              <Badge variant="outline" className="gap-2">
                <Zap className="h-3 w-3" />
                Real API Integration
              </Badge>
            </div>

            <h1 className="mb-4 text-3xl font-bold md:text-5xl">
              Cell Surface Drug Target Discovery
            </h1>

            <p className="mb-8 text-lg text-muted-foreground">
              Identify and prioritize cell surface proteins for therapeutic targets. 41+ verified proteins spanning ovarian cancer (33) and pan-cancer immunology (8).
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button size="lg">Get Started</Button>
              <Button size="lg" variant="outline">Learn More</Button>
            </div>

            {/* Search Bar */}
            <div className="mt-12 flex justify-center">
              <div className="w-full max-w-2xl space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search 41+ cell surface proteins (e.g., MUC16, FOLR1, IL1RAP, HER2)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                      className="pl-10"
                    />
                  </div>
                  <Button onClick={handleSearch}>Search</Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Search Results */}
        {showResults && (
          <section className="border-t px-4 py-8">
            <div className="mx-auto max-w-6xl">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Search Results</h2>
                  <p className="text-sm text-muted-foreground">
                    Found {results.length} target{results.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={clearSearch}>
                  Clear
                </Button>
              </div>

              {results.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                  <p className="text-muted-foreground">No targets found matching your search</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {results.map((target) => (
                    <Card
                      key={target.id}
                      className="cursor-pointer p-4 transition-all hover:shadow-lg hover:border-primary"
                      onClick={() => handleTargetClick(target.gene)}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-bold text-lg text-primary">{target.gene}</h3>
                          <p className="text-sm text-muted-foreground">{target.name}</p>
                        </div>
                        <Badge>{target.priority}</Badge>
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">Click to view details →</p>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Featured Targets */}
        {!showResults && (
          <>
            <section className="border-t px-4 py-8">
              <div className="mx-auto max-w-6xl">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">Featured Targets</h2>
                  <p className="text-sm text-muted-foreground mt-1">41 verified cell surface proteins: 33 OVCA targets + 8 pan-cancer IL receptor superfamily members</p>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {TARGETS.slice(0, 8).map((target) => (
                    <Card
                      key={target.id}
                      className="cursor-pointer p-4 transition-all hover:shadow-lg hover:border-primary"
                      onClick={() => handleTargetClick(target.gene)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-bold text-primary">{target.gene}</h3>
                          <p className="text-xs text-muted-foreground">{target.name}</p>
                        </div>
                        <Badge variant="secondary">{target.priority}</Badge>
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
                        View <ArrowRight className="h-3 w-3" />
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            </section>

            {/* Features */}
            <section className="border-t px-4 py-8">
              <div className="mx-auto max-w-6xl">
                <h2 className="mb-6 text-center text-2xl font-bold">Platform Features</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  <Card className="p-6">
                    <h3 className="font-bold">Multi-Source Data</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Integrated from UniProt, GTEx, TCGA, and more
                    </p>
                  </Card>
                  <Card className="p-6">
                    <h3 className="font-bold">Advanced Analysis</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Priority scoring and expression profiling
                    </p>
                  </Card>
                  <Card className="p-6">
                    <h3 className="font-bold">Interactive Tools</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Visualizations and detailed profiles
                    </p>
                  </Card>
                  <Card
                    className="p-6 cursor-pointer transition-all hover:shadow-lg border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20"
                    onClick={() => navigate("/surface-explorer")}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Network className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                      <h3 className="font-bold text-blue-900 dark:text-blue-100">Surface Explorer</h3>
                    </div>
                    <p className="mt-2 text-sm text-blue-700 dark:text-blue-300">
                      Download, cluster, and analyze 150+ surface proteins using k-means
                    </p>
                    <p className="mt-3 text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      Launch <ArrowRight className="h-3 w-3" />
                    </p>
                  </Card>
                </div>
              </div>
            </section>
          </>
        )}

        {/* Footer */}
        <footer className="border-t px-4 py-8">
          <div className="mx-auto max-w-6xl text-center text-sm text-muted-foreground">
            <p>CellSurf — Cell Surface Drug Target Discovery Platform</p>
          </div>
        </footer>
      </div>
    </Layout>
  );
}
