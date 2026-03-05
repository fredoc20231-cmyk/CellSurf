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
      const searchParams = new URLSearchParams();
      if (queryParams.query) searchParams.append("query", queryParams.query);
      if (queryParams.page) searchParams.append("page", String(queryParams.page));
      if (queryParams.limit) searchParams.append("limit", String(queryParams.limit));
      if (queryParams.sortBy) searchParams.append("sortBy", queryParams.sortBy);
      if (queryParams.sortOrder) searchParams.append("sortOrder", queryParams.sortOrder);
      if (queryParams.minPriority !== undefined)
        searchParams.append("minPriority", String(queryParams.minPriority));
      if (queryParams.maxPriority !== undefined)
        searchParams.append("maxPriority", String(queryParams.maxPriority));

      const res = await fetch(`/api/targets/search?${searchParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch targets");
      return res.json() as Promise<SearchResponse>;
    },
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 1, // Only retry once
    throwOnError: false, // Don't throw errors, let component handle them
  });
}
