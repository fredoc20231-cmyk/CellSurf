import "dotenv/config";
import express from "express";
import { evidenceCatalog, profile } from "../shared/evidence";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleSearchTargets, handleGetTarget, handleListTargets } from "./routes/targets";
import { handleRefreshData, handleGetSynthesis, handleGetExpressionProfile } from "./routes/live-data";
import { handleContactSubmission } from "./routes/contact";
import {
  handleRecordSearch,
  handleGetProteinInsights,
  handleGetNovelPredictions,
  handleGetLearningStats,
} from "./routes/learning";
import surfaceExplorerRouter from "./routes/surface-explorer";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/api/evidence", (_req,res)=>{res.json(evidenceCatalog());});
  app.get("/api/evidence/:gene", (req,res)=>{const p=profile(req.params.gene);res.status(p.status==="missing"?404:200).json(p);});
  // Quarantine historical endpoints until biological evidence is validated.
  app.use("/api", (req,res,next)=>{if (/^\/(targets|refresh-data|learning|surface-explorer)(\/|$)/.test(req.path)) {res.status(503).json({status:"unavailable",reason:"Legacy unvalidated analysis quarantined; use /api/evidence."});return;}next();});
  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Cell Surface Drug Target Database API routes
  app.get("/api/targets/search", handleSearchTargets);
  app.get("/api/targets", handleListTargets);
  app.get("/api/targets/:geneId", handleGetTarget);

  // Live Data Integration Routes
  app.post("/api/refresh-data", handleRefreshData);
  app.get("/api/targets/:geneId/synthesis", handleGetSynthesis);
  app.get("/api/targets/:geneId/expression", handleGetExpressionProfile);

  // Contact & Support Routes
  app.post("/api/contact", handleContactSubmission);

  // Advanced Learning & Insights Routes
  app.post("/api/learning/record-search", handleRecordSearch);
  app.get("/api/learning/insights", handleGetProteinInsights);
  app.post("/api/learning/predictions", handleGetNovelPredictions);
  app.get("/api/learning/stats", handleGetLearningStats);

  // Surface Protein Explorer Workflow Routes
  app.use(surfaceExplorerRouter);

  return app;
}
