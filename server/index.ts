import "dotenv/config";
import express from "express";
import cors from "cors";
import { evidenceCatalog, profile } from "../shared/evidence";
import { handleDemo } from "./routes/demo";
import { createContactHandler } from "./routes/contact";
import { handleApiError } from "./api-error";
import { referenceRelease } from "./reference-release";
import { createCellChatRouter } from "./routes/cellchat";

export const API_BODY_LIMIT = "32kb";

export function createServer() {
  const app = express();
  const api = express.Router();
  app.disable("x-powered-by");

  api.use((_req, res, next) => {
    res.set({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    next();
  });

  // Historical modules are deliberately NOT imported or registered. Block all
  // methods before parsing bodies, including case-insensitive and nested paths.
  api.use(
    ["/targets", "/refresh-data", "/learning", "/surface-explorer"],
    (_req, res) => {
      res.status(503).json({
        status: "unavailable",
        reason: "Legacy unvalidated analysis quarantined; use /api/evidence.",
      });
    },
  );

  // Dedicated bounded, token-gated runner before the small global JSON parser.
  api.use("/cellchat", createCellChatRouter());
  api.use(cors());
  api.use(
    express.json({ limit: API_BODY_LIMIT, strict: true, inflate: false }),
  );
  api.use(
    express.urlencoded({
      extended: false,
      limit: API_BODY_LIMIT,
      parameterLimit: 20,
      inflate: false,
    }),
  );

  api.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      service: "cellsurf-evidence",
      evidence: "bundled_reference",
      legacyAnalysis: "quarantined",
    });
  });

  api.get("/reference-release", (_req, res) => {
    res.json(referenceRelease);
  });

  // Keep the public catalogue array and individual profile contracts unchanged.
  api.get("/evidence", (_req, res) => {
    res.set("X-CellSurf-Reference-Release", referenceRelease.releaseId);
    res.json(evidenceCatalog());
  });
  api.get("/evidence/:gene", (req, res) => {
    res.set("X-CellSurf-Reference-Release", referenceRelease.releaseId);
    const gene = req.params.gene.trim().toUpperCase();
    if (!/^[A-Z0-9_.-]{1,64}$/.test(gene)) {
      res.status(400).json({
        error:
          "Gene must be a symbol of 1–64 letters, digits, dots, underscores or hyphens.",
        code: "INVALID_GENE",
      });
      return;
    }
    const result = profile(gene);
    res.status(result.status === "missing" ? 404 : 200).json(result);
  });

  api.get("/ping", (_req, res) => {
    res.json({ message: process.env.PING_MESSAGE ?? "ping" });
  });
  api.get("/demo", handleDemo);
  api.post("/contact", createContactHandler());

  // Keep unknown APIs inside the API boundary in development, Node and Netlify.
  api.use((_req, res) => {
    res
      .status(404)
      .json({ error: "API endpoint not found", code: "API_NOT_FOUND" });
  });
  api.use(handleApiError);
  app.use("/api", api);

  return app;
}
