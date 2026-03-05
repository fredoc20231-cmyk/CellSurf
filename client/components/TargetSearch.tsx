import { useState, useCallback, memo } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface TargetSearchFilters {
  query: string;
  priorityTier?: string;
  sortBy: "priority" | "name";
  sortOrder: "desc" | "asc";
}

interface TargetSearchProps {
  filters: TargetSearchFilters;
  onFiltersChange: (filters: TargetSearchFilters) => void;
  resultCount?: number;
  isLoading?: boolean;
}

const TargetSearchContent = ({
  filters,
  onFiltersChange,
  resultCount,
  isLoading,
}: TargetSearchProps) => {
  const [localQuery, setLocalQuery] = useState(filters.query);

  const handleSearch = useCallback(() => {
    onFiltersChange({ ...filters, query: localQuery });
  }, [filters, localQuery, onFiltersChange]);

  const handlePriorityTierChange = useCallback(
    (tier: string) => {
      const newTier = tier === "all" ? undefined : tier;
      onFiltersChange({ ...filters, priorityTier: newTier });
    },
    [filters, onFiltersChange]
  );

  const handleSortChange = useCallback(
    (value: "priority" | "name") => {
      onFiltersChange({ ...filters, sortBy: value });
    },
    [filters, onFiltersChange]
  );

  const clearFilters = useCallback(() => {
    setLocalQuery("");
    onFiltersChange({
      query: "",
      priorityTier: undefined,
      sortBy: "priority",
      sortOrder: "desc",
    });
  }, [onFiltersChange]);

  const hasActiveFilters = filters.query || filters.priorityTier;

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by gene name, protein name, or description..."
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-10"
          />
        </div>
        <Button onClick={handleSearch} disabled={isLoading}>
          {isLoading ? "Searching..." : "Search"}
        </Button>
      </div>

      {/* Filters and Results Info */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Priority Tier Filter */}
          <Select
            value={filters.priorityTier || "all"}
            onValueChange={handlePriorityTierChange}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priority Tiers</SelectItem>
              <SelectItem value="Premium">Premium</SelectItem>
              <SelectItem value="High">High</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort By */}
          <Select value={filters.sortBy} onValueChange={handleSortChange}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="priority">Sort by Priority</SelectItem>
              <SelectItem value="name">Sort by Name</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between gap-4">
          {resultCount !== undefined && (
            <span className="text-sm text-muted-foreground">
              {resultCount} target{resultCount !== 1 ? "s" : ""} found
            </span>
          )}

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">Active filters:</span>
          {filters.query && (
            <Badge variant="secondary">
              Search: {filters.query}
              <button
                onClick={() => {
                  setLocalQuery("");
                  onFiltersChange({ ...filters, query: "" });
                }}
                className="ml-1"
              >
                ×
              </button>
            </Badge>
          )}
          {filters.priorityTier && (
            <Badge variant="secondary">
              Priority: {filters.priorityTier}
              <button
                onClick={() => {
                  onFiltersChange({ ...filters, priorityTier: undefined });
                }}
                className="ml-1"
              >
                ×
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
};

// Memoized TargetSearch component
export const TargetSearch = memo(TargetSearchContent);
