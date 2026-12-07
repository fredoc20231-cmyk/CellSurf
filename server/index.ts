import "dotenv/config";
import express, { type RequestHandler } from "express";
import cors from "cors";
import { evidenceCatalog, profile } from "../shared/evidence";
import { handleDemo } from "./routes/demo";
import { createContactHandler } from "./routes/contact";
import { handleApiError } from "./api-error";
import { referenceRelease } from "./reference-release";
import { createCellChatRouter } from "./routes/cellchat";
import { parseTrustProxy } from "./security";

export const API_BODY_LIMIT = "32kb";

export interface CreateServerOptions {
  /**
   * Mount the CellChat runner route. It spawns a native R process, so it must
   * only exist on a trusted long-running Node deployment. Serverless adapters
   * pass `false`; the route then answers 503 regardless of environment
   * variables, so a stray CELLSURF_CELLCHAT_ENABLED cannot enable it there.
   */
  cellChat?: boolean;
  /** Middleware registered before every route (used for production headers). */
  preRoutes?: RequestHandler;
}

export function createServer(options: CreateServerOptions = {}) {
  const { cellChat = true, preRoutes } = options;
  const app = express();
  const api = express.Router();
  app.disable("x-powered-by");

  // Per-client limits (e.g. /api/contact) need the real client address. Behind a
  // reverse proxy every request otherwise appears to come from the proxy.
  const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
  if (trustProxy !== undefined) app.set("trust proxy", trustProxy);
  if (preRoutes) app.use(preRoutes);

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

  // CORS preflight alone does not prevent simple cross-origin form POSTs.
  // Check the browser's actual Origin before any state-changing API route.
  api.use((req, res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("Origin");
      const site = req.get("Sec-Fetch-Site");
      if (site === "cross-site" || site === "same-site" ||
          (origin !== undefined && origin !== `${req.protocol}://${req.get("Host")}`)) {
        res.status(403).json({ error: "Cross-origin writes are not allowed", code: "ORIGIN_FORBIDDEN" });
        return;
      }
    }
    next();
  });

  // Dedicated bounded, token-gated runner before the small global JSON parser.
  if (cellChat) {
    api.use("/cellchat", createCellChatRouter());
  } else {
    api.use("/cellchat", (_req, res) => {
      res.status(503).json({
        error:
          "CellChat runner is not available in this deployment. Use local R execution and import results.",
        code: "CELLCHAT_UNAVAILABLE",
      });
    });
  }
  // Public reference data is read-only. Cross-origin browsers may only read it;
  // state-changing methods (e.g. POST /contact) fail CORS preflight and stay
  // same-origin only.
  api.use(cors({ methods: ["GET", "HEAD"], maxAge: 600 }));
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
