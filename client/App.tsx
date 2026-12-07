import "./global.css";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const Evidence = lazy(() => import("./pages/Evidence"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ReferenceDatabase = lazy(() => import("./pages/ReferenceDatabase"));
const ReferenceDetail = lazy(() => import("./pages/ReferenceDetail"));
const ReferenceCompare = lazy(() => import("./pages/ReferenceCompare"));
const ReferenceMethods = lazy(() => import("./pages/ReferenceMethods"));
const ReferenceHelp = lazy(() => import("./pages/ReferenceHelp"));
const ReferenceRelease = lazy(() => import("./pages/ReferenceRelease"));
const ReferenceHome = lazy(() => import("./pages/ReferenceHome"));
const ReferenceVisualizations = lazy(
  () => import("./pages/ReferenceVisualizations"),
);
const ReferenceSurfaceExplorer = lazy(
  () => import("./pages/ReferenceSurfaceExplorer"),
);
const Communication = lazy(() => import("./pages/Communication"));
const CommunicationCompare = lazy(() => import("./pages/CommunicationCompare"));
const queryClient = new QueryClient();

export const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense
            fallback={
              <div
                role="status"
                className="p-8 text-center text-muted-foreground"
              >
                Loading CellSurf workspace…
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<ReferenceHome />} />
              <Route path="/database" element={<ReferenceDatabase />} />
              <Route path="/targets/:geneId" element={<ReferenceDetail />} />
              <Route path="/evidence" element={<Evidence />} />
              <Route path="/communication" element={<Communication />} />
              <Route path="/communication/compare" element={<CommunicationCompare />} />
              <Route path="/compare" element={<ReferenceCompare />} />
              <Route path="/analysis" element={<Evidence title="Analysis" />} />
              <Route
                path="/visualizations"
                element={<ReferenceVisualizations />}
              />
              <Route
                path="/surface-explorer"
                element={<ReferenceSurfaceExplorer />}
              />
              <Route path="/docs" element={<ReferenceMethods />} />
              <Route path="/help" element={<ReferenceHelp />} />
              <Route path="/release" element={<ReferenceRelease />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
