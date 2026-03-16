import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Database as DatabaseIcon, Globe, AlertCircle } from "lucide-react";
import { SearchResponse } from "@shared/api";

export default function Database() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("priority");
  const [searchRemote, setSearchRemote] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["targets-database", searchQuery, page, sortBy, searchRemote],
    queryFn: async () => {
      const params = new URLSearchParams({
        query: searchQuery,
        page: page.toString(),
        limit: "20",
        sortBy,
        sortOrder: "desc",
        searchRemote: searchRemote.toString(),
      });
      const res = await fetch(`/api/targets/search?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch targets");
      return res.json() as Promise<SearchResponse>;
    },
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
            ) : error ? (
              <Card className="border-destructive p-6">
                <p className="text-destructive">Error loading targets</p>
              </Card>
            ) : !data || data.targets.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No targets found matching your search</p>
              </Card>
            ) : (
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
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
