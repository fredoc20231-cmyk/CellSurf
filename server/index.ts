import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { handleSearchTargets, handleGetTarget, handleListTargets } from "./routes/targets";
import { handleRefreshData, handleGetSynthesis, handleGetExpressionProfile } from "./routes/live-data";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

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

  return app;
}
