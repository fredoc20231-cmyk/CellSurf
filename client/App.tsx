import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import TargetDetail from "./pages/TargetDetail";
import Database from "./pages/Database";
import Analysis from "./pages/Analysis";
import Visualizations from "./pages/Visualizations";
import SurfaceExplorer from "./pages/SurfaceExplorer";
import Docs from "./pages/Docs";
import Help from "./pages/Help";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/targets/:geneId" element={<TargetDetail />} />
          <Route path="/database" element={<Database />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/visualizations" element={<Visualizations />} />
          <Route path="/surface-explorer" element={<SurfaceExplorer />} />
          <Route path="/docs" element={<Docs />} />
          <Route path="/help" element={<Help />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
