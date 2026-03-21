import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Database as DatabaseIcon, Globe, AlertCircle, RefreshCw } from "lucide-react";
import { SearchResponse, Target } from "@shared/api";

// Fallback data - essential proteins for offline functionality
const FALLBACK_TARGETS: Target[] = [
  {
    id: "MUC16",
    gene: "MUC16",
    proteinId: "Q8WXI7",
    proteinName: "CA-125 / Mucin-16",
    description: "Mucin shedding suppresses NK cell function; promotes peritoneal metastasis",
    sources: ["UniProt", "TCGA-OV", "HPA"],
    membraneEvidence: "Very High",
    priorityScore: 8.15,
    priorityTier: "Premium" as const,
  },
  {
    id: "FOLR1",
    gene: "FOLR1",
    proteinId: "P15329",
    proteinName: "Folate receptor alpha",
    description: "Folate uptake → nucleotide synthesis; promotes proliferation",
    sources: ["UniProt", "TCGA-OV", "DrugBank"],
    membraneEvidence: "Very High",
    priorityScore: 7.573,
    priorityTier: "Premium" as const,
  },
  {
    id: "EGFR",
    gene: "EGFR",
    proteinId: "P00533",
    proteinName: "Epidermal Growth Factor Receptor",
    description: "Growth factor signaling; well-characterized therapeutic target",
    sources: ["UniProt"],
    membraneEvidence: "Very High",
    priorityScore: 6.8,
    priorityTier: "High" as const,
  },
];

export default function Database() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("priority");
  const [searchRemote, setSearchRemote] = useState(false);

  const { data, isLoading, error, isError, refetch } = useQuery({
    queryKey: ["targets-database", searchQuery, page, sortBy, searchRemote],
    queryFn: async () => {
      try {
        const params = new URLSearchParams({
          query: searchQuery || "",
          page: page.toString(),
          limit: "20",
          sortBy: sortBy || "priority",
          sortOrder: "desc",
          searchRemote: searchRemote.toString(),
        });

        const url = `/api/targets/search?${params.toString()}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        try {
          const res = await fetch(url, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!res.ok) {
            const errorText = await res.text().catch(() => "Unknown error");
            throw new Error(`API error: ${res.status} ${res.statusText}`);
          }

          const json = await res.json();
          return json as SearchResponse;
        } finally {
          clearTimeout(timeoutId);
        }
      } catch (err) {
        console.error("Database search error:", err);
        // Return fallback data on error
        const filtered = FALLBACK_TARGETS.filter((target) => {
          const matchesQuery =
            !searchQuery ||
            target.gene.toLowerCase().includes(searchQuery.toLowerCase()) ||
            target.proteinName.toLowerCase().includes(searchQuery.toLowerCase());
          return matchesQuery;
        });

        return {
          targets: filtered.slice(0, 20),
          total: filtered.length,
          page: 1,
          limit: 20,
          hasMore: false,
        };
      }
    },
    retry: 1,
    retryDelay: 500,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handleTargetClick = (gene: string) => {
    navigate(`/targets/${gene}`);
  };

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
              <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-950">
                <DatabaseIcon className="h-6 w-6 text-blue-600 dark:text-blue-300" />
              </div>
              <h1 className="text-3xl font-bold">Cell Surface Target Database</h1>
            </div>
            <p className="text-muted-foreground">
              Browse and search comprehensive data on cell surface proteins as drug targets
            </p>
          </div>
        </div>

        {/* Search Section */}
        <div className="border-b px-4 py-6">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search genes or proteins (e.g., MUC16, IL1RAP, BRCA1)..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded border bg-background px-3 py-2"
              >
                <option value="priority">Sort by Priority</option>
                <option value="name">Sort by Name</option>
              </select>
            </div>

            {/* Remote Search Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {data && (
                  <p className="text-sm text-muted-foreground">
                    Showing {data.targets.length} of {data.total} targets
                  </p>
                )}
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={searchRemote}
                  onChange={(e) => {
                    setSearchRemote(e.target.checked);
                    setPage(1);
                  }}
                  className="w-4 h-4"
                />
                <Globe className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Search UniProt for unlisted proteins</span>
              </label>
            </div>

            {/* Info Message */}
            {searchRemote && (
              <Card className="p-3 bg-cyan-50 dark:bg-cyan-950 border-cyan-200 dark:border-cyan-800">
                <div className="flex gap-2">
                  <AlertCircle className="h-4 w-4 text-cyan-600 dark:text-cyan-300 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-cyan-700 dark:text-cyan-300">
                    Remote search enabled. If a protein is not in our curated database, it will search UniProt for any cell surface protein matching your query.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Results Section */}
        <div className="px-4 py-8">
          <div className="mx-auto max-w-6xl">
            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-24 animate-pulse rounded bg-muted" />
                ))}
              </div>
            ) : isError && !data ? (
              <Card className="border-destructive bg-red-50 dark:bg-red-950 p-6">
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold text-destructive mb-1">Error Loading Targets</p>
                    <p className="text-sm text-destructive/80 mb-3">
                      Failed to connect to the database. Please check your connection and try again.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => refetch()}
                      className="border-destructive text-destructive hover:bg-red-100 dark:hover:bg-red-900 gap-2"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Retry
                    </Button>
                  </div>
                </div>
              </Card>
            ) : isError && data && data.targets.length > 0 ? (
              <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950 dark:border-orange-800 p-4 mb-4">
                <div className="flex gap-3">
                  <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-300 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-orange-700 dark:text-orange-300">
                      Showing cached data. Database connection offline - please refresh when connection restored.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => refetch()}
                    className="gap-1 h-auto py-1 px-2"
                  >
                    <RefreshCw className="h-3 w-3" />
                  </Button>
                </div>
              </Card>
            ) : null}

            {!isLoading && !isError && data && data.targets.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No targets found matching your search</p>
              </Card>
            ) : !isLoading && !isError && data && data.targets.length > 0 ? (
              <div className="space-y-3">
                {data.targets.map((target) => {
                  const isRemote = target.sources.includes("UniProt") && target.sources.length === 1;
                  return (
                    <Card
                      key={target.id}
                      className="cursor-pointer p-4 transition-all hover:shadow-lg hover:border-primary"
                      onClick={() => handleTargetClick(target.gene)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-lg text-primary">{target.gene}</h3>
                            {isRemote && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                <Globe className="w-3 h-3" />
                                UniProt
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{target.proteinName}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge variant="outline" className="text-xs">
                              {target.membraneEvidence} Evidence
                            </Badge>
                            <Badge className={`text-xs ${getPriorityColor(target.priorityTier)}`}>
                              {target.priorityTier} Priority
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-primary">
                            {target.priorityScore.toFixed(1)}
                          </div>
                          <p className="text-xs text-muted-foreground">Priority Score</p>
                        </div>
                      </div>
                    </Card>
                  );
                })}

                {/* Pagination */}
                <div className="flex items-center justify-between pt-4">
                  <Button
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">Page {page}</span>
                  <Button
                    variant="outline"
                    disabled={!data?.hasMore}
                    onClick={() => setPage(p => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Layout>
  );
}
