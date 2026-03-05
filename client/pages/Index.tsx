import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { TargetSearchFilters } from "@/components/TargetSearch";
import { useTargetSearch } from "@/hooks/useTargetSearch";
import {
  HeroSection,
  SearchSection,
  ScrollIndicator,
  FeaturedTargetsSection,
  SearchResultsSection,
  FeaturesSection,
  Footer,
} from "./IndexSections";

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

  const handleFiltersChange = useCallback((newFilters: TargetSearchFilters) => {
    setFilters(newFilters);
  }, []);

  const handleShowResults = useCallback(() => {
    setShowResults(true);
  }, []);

  const handleFeaturedClick = useCallback(
    (gene: string) => {
      navigate(`/targets/${gene}`);
    },
    [navigate]
  );

  return (
    <Layout>
      <div className="min-h-screen">
        <HeroSection />

        <div className="px-4">
          <SearchSection
            filters={filters}
            onFiltersChange={handleFiltersChange}
            isLoading={isLoading}
            onShowResults={handleShowResults}
          />

          {!showResults && <ScrollIndicator />}
        </div>

        {showResults && searchResults && (
          <SearchResultsSection searchResults={searchResults} isLoading={isLoading} />
        )}

        {!showResults && (
          <>
            <FeaturedTargetsSection onTargetClick={handleFeaturedClick} />
            <FeaturesSection />
          </>
        )}

        <Footer />
      </div>
    </Layout>
  );
}
