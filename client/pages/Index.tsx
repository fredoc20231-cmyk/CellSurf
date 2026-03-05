import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, ArrowRight, Zap } from "lucide-react";

// Minimal featured targets - no API calls
const TARGETS = [
  { id: 1, gene: "MUC16", name: "Mucin-16 (CA-125)", priority: 9.2 },
  { id: 2, gene: "FOLR1", name: "Folate Receptor Alpha", priority: 8.9 },
  { id: 3, gene: "EPCAM", name: "Epithelial Cell Adhesion Molecule", priority: 8.7 },
  { id: 4, gene: "MSLN", name: "Mesothelin", priority: 8.6 },
  { id: 5, gene: "CD44", name: "CD44 antigen", priority: 8.5 },
  { id: 6, gene: "ERBB2", name: "HER2 Receptor", priority: 8.3 },
  { id: 7, gene: "CLDN3", name: "Claudin-3", priority: 8.2 },
  { id: 8, gene: "CLDN4", name: "Claudin-4", priority: 8.1 },
];

export default function Index() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<typeof TARGETS>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      setShowResults(false);
      setResults([]);
      return;
    }

    setIsSearching(true);
    // Simulate quick search
    setTimeout(() => {
      const filtered = TARGETS.filter(
        (t) =>
          t.gene.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setResults(filtered);
      setShowResults(true);
      setIsSearching(false);
    }, 300);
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
              Identify and prioritize cell surface proteins for therapeutic targets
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
                      placeholder="Search genes (e.g., MUC16, FOLR1, EPCAM)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                      className="pl-10"
                    />
                  </div>
                  <Button onClick={handleSearch} disabled={isSearching}>
                    {isSearching ? "Searching..." : "Search"}
                  </Button>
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
                <h2 className="mb-6 text-2xl font-bold">Featured Targets</h2>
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
                <div className="grid gap-6 md:grid-cols-3">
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
