import { useQuery } from "@tanstack/react-query";
import { SearchResponse, TargetSearchParams } from "@shared/api";

export function useTargetSearch(params: TargetSearchParams & { enabled?: boolean }) {
  const { enabled = true, ...queryParams } = params;

  return useQuery({
    queryKey: [
      "targets-search",
      queryParams.query,
      queryParams.page,
      queryParams.sortBy,
      queryParams.sortOrder,
    ],
    queryFn: async () => {
      try {
        const searchParams = new URLSearchParams();
        if (queryParams.query) searchParams.append("query", queryParams.query);
        if (queryParams.page) searchParams.append("page", String(queryParams.page));
        if (queryParams.limit) searchParams.append("limit", String(queryParams.limit));
        if (queryParams.sortBy) searchParams.append("sortBy", queryParams.sortBy);
        if (queryParams.sortOrder) searchParams.append("sortOrder", queryParams.sortOrder);

        const res = await fetch(`/api/targets/search?${searchParams.toString()}`);
        if (!res.ok) {
          throw new Error(`API error: ${res.status}`);
        }
        return res.json() as Promise<SearchResponse>;
      } catch (err) {
        console.error("Search error:", err);
        throw err;
      }
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 0,
  });
}
