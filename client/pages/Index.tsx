import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { TargetSearch, TargetSearchFilters } from "@/components/TargetSearch";
import { TargetTable } from "@/components/TargetTable";
import { useTargetSearch } from "@/hooks/useTargetSearch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Beaker, Database, Zap, ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FEATURED_TARGETS = [
  {
    gene: "MUC16",
    name: "Mucin-16 (CA-125)",
    priority: 9.2,
    description: "Ovarian cancer biomarker",
  },
  {
    gene: "FOLR1",
    name: "Folate Receptor Alpha",
    priority: 8.9,
    description: "Drug repurposing potential",
  },
  {
    gene: "EPCAM",
    name: "Epithelial Cell Adhesion Molecule",
    priority: 8.7,
    description: "Cell surface marker",
  },
  {
    gene: "MSLN",
    name: "Mesothelin",
    priority: 8.6,
    description: "Immunotherapy target",
  },
];

export default function Index() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<TargetSearchFilters>({
    query: "",
    sortBy: "priority",
    sortOrder: "desc",
  });
  const [showResults, setShowResults] = useState(false);

  const { data: searchResults, isLoading } = useTargetSearch({
    query: filters.query,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    limit: 10,
    enabled: showResults && filters.query.length > 0,
  });

  const handleFiltersChange = (newFilters: TargetSearchFilters) => {
    setFilters(newFilters);
    if (newFilters.query.length > 0) {
      setShowResults(true);
    }
  };

  const handleFeaturedClick = (gene: string) => {
    navigate(`/targets/${gene}`);
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-b from-blue-50 via-white to-white dark:from-slate-950 dark:via-background dark:to-background">
        {/* Hero Section */}
        <section className="px-4 py-16 md:py-24 lg:py-32">
          <div className="mx-auto max-w-4xl">
            {/* Announcement Badge */}
            <div className="mb-8 flex justify-center">
              <Badge variant="outline" className="gap-2">
                <Zap className="h-3 w-3" />
                Powered by Real API Integration
              </Badge>
            </div>

            {/* Main Heading */}
            <div className="text-center">
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                Cell Surface Drug Target{" "}
                <span className="bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                  Discovery Platform
                </span>
              </h1>

              <p className="mb-8 text-xl text-muted-foreground md:text-2xl">
                Identify, analyze, and prioritize cell surface proteins for therapeutic
                intervention. Comprehensive data integration from UniProt, GTEx, TCGA, and more.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
                <Button size="lg" className="gap-2">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Button>
                <Button size="lg" variant="outline">
                  View Documentation
                </Button>
              </div>
            </div>

            {/* Search Bar Highlight */}
            <div className="mt-16 flex justify-center">
              <div className="w-full max-w-2xl rounded-lg border bg-card p-2 shadow-xl">
                <TargetSearch
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  isLoading={isLoading}
                />
              </div>
            </div>

            {/* Scroll Indicator */}
            {!showResults && (
              <div className="mt-16 flex justify-center">
                <div className="animate-bounce">
                  <ChevronDown className="h-6 w-6 text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Search Results */}
        {showResults && searchResults && (
          <section className="border-t px-4 py-12 md:py-16">
            <div className="mx-auto max-w-6xl">
              <div className="mb-8">
                <h2 className="mb-2 text-2xl font-bold">Search Results</h2>
                <p className="text-muted-foreground">
                  Found {searchResults.total} target{searchResults.total !== 1 ? "s" : ""}
                </p>
              </div>
              <TargetTable targets={searchResults.targets} isLoading={isLoading} />
            </div>
          </section>
        )}

        {/* Featured Targets Section */}
        {!showResults && (
          <section className="px-4 py-12 md:py-16">
            <div className="mx-auto max-w-6xl">
              <div className="mb-12">
                <h2 className="mb-2 text-3xl font-bold">Featured Targets</h2>
                <p className="text-muted-foreground">
                  Explore high-priority cell surface proteins with therapeutic potential
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {FEATURED_TARGETS.map((target) => (
                  <button
                    key={target.gene}
                    onClick={() => handleFeaturedClick(target.gene)}
                    className="group rounded-lg border bg-card p-6 text-left transition-all hover:border-primary hover:shadow-lg hover:-translate-y-0.5"
                  >
                    <div className="mb-4 flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-lg group-hover:text-primary transition-colors">
                          {target.gene}
                        </h3>
                        <p className="text-sm text-muted-foreground">{target.name}</p>
                      </div>
                      <Badge className="bg-primary/10 text-primary">{target.priority}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{target.description}</p>
                    <div className="mt-4 flex items-center gap-2 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                      View Details <ArrowRight className="h-3 w-3" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Features Section */}
        {!showResults && (
          <section className="border-t px-4 py-12 md:py-16">
            <div className="mx-auto max-w-6xl">
              <h2 className="mb-12 text-center text-3xl font-bold">Comprehensive Platform</h2>

              <div className="grid gap-8 md:grid-cols-3">
                <div className="space-y-4">
                  <div className="rounded-lg bg-blue-100 p-3 w-fit dark:bg-blue-950">
                    <Database className="h-6 w-6 text-blue-600 dark:text-blue-300" />
                  </div>
                  <h3 className="text-xl font-semibold">Multi-Source Data</h3>
                  <p className="text-muted-foreground">
                    Integrated data from UniProt, HPA, GTEx, TCGA, and drug databases
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="rounded-lg bg-cyan-100 p-3 w-fit dark:bg-cyan-950">
                    <Beaker className="h-6 w-6 text-cyan-600 dark:text-cyan-300" />
                  </div>
                  <h3 className="text-xl font-semibold">Advanced Analysis</h3>
                  <p className="text-muted-foreground">
                    Priority scoring, expression profiling, and drug repurposing analysis
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="rounded-lg bg-purple-100 p-3 w-fit dark:bg-purple-950">
                    <Zap className="h-6 w-6 text-purple-600 dark:text-purple-300" />
                  </div>
                  <h3 className="text-xl font-semibold">Interactive Tools</h3>
                  <p className="text-muted-foreground">
                    Visualizations, heatmaps, and detailed target profiles
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="border-t px-4 py-12">
          <div className="mx-auto max-w-6xl text-center text-sm text-muted-foreground">
            <p>CellSurf — Cell Surface Drug Target Discovery Platform</p>
            <p className="mt-2">
              Data integration from UniProt, HPA, GTEx, TCGA, DGIdb, and ClinicalTrials.gov
            </p>
          </div>
        </footer>
      </div>
    </Layout>
  );
}
