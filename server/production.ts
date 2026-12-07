import path from "node:path";
import express from "express";
import { createServer } from "./index";
import { securityHeaders } from "./security";

/** A separate factory allows production routing tests without starting a service. */
export function createProductionServer(distPath: string) {
  // Headers are registered first so they cover /api, static files and the SPA.
  const app = createServer({ preRoutes: securityHeaders() });
  const spaPath = path.resolve(distPath);
  app.use(express.static(spaPath));

  // Express 5 requires a named wildcard; braces include the root route.
  app.get("/{*path}", (req, res, next) => {
    // Missing assets must not be returned as HTML and then executed as scripts.
    if (
      req.path.startsWith("/assets/") ||
      path.extname(req.path) ||
      !req.accepts("html")
    ) {
      res.status(404).json({ error: "Resource not found" });
      return;
    }
    res.sendFile(path.join(spaPath, "index.html"), (error) => {
      if (!error) return;
      if (res.headersSent) {
        next(error);
        return;
      }
      console.error("[Server] Built frontend could not be served");
      res.status(503).json({ error: "Frontend build is unavailable" });
    });
  });

  return app;
}
