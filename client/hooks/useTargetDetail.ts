import { useQuery } from "@tanstack/react-query";
import { TargetDetailResponse } from "@shared/api";

export function useTargetDetail(geneId: string | undefined) {
  return useQuery({
    queryKey: ["target-detail", geneId],
    queryFn: async () => {
      if (!geneId) throw new Error("Gene ID is required");

      const res = await fetch(`/api/targets/${geneId}`);
      if (!res.ok) throw new Error(`Failed to fetch target: ${geneId}`);
      return res.json() as Promise<TargetDetailResponse>;
    },
    enabled: !!geneId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
}
