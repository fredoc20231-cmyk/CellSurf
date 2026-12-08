import { stat } from "node:fs/promises";
import path from "node:path";
import { constants as zlibConstants } from "node:zlib";
import compression from "compression";
import express, { Router, type RequestHandler } from "express";
import { createServer } from "./index";
import { securityHeaders } from "./security";

/** Vite content-hashes everything under /assets, so those files never change. */
export const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";
/** The HTML shell names the current hashed bundles: always revalidate it so a
 * new deploy takes effect immediately instead of serving a stale shell. */
export const REVALIDATE_CACHE = "no-cache";
const SHORT_CACHE = "public, max-age=3600";

/** Extensions scripts/precompress.ts writes .br/.gz variants for. */
const PRECOMPRESSED_EXTENSIONS = new Set([
  ".js",
  ".css",
  ".html",
  ".svg",
  ".json",
  ".txt",
  ".xml",
  ".webmanifest",
]);

/**
 * Dynamic (per-request) brotli settings. compression's default 4 MB window
 * allocates several MB of encoder state per concurrent stream, which for the
 * ~100 KB API payloads here only inflated resident memory (measured: ~325 MB vs
 * ~90 MB under 50 concurrent clients) without improving the compressed size.
 * Static assets are precompressed at max quality at build time instead.
 */
export const DYNAMIC_BROTLI_PARAMS = {
  [zlibConstants.BROTLI_PARAM_LGWIN]: 16,
};

function cacheControlFor(root: string, file: string) {
  const relative = path.relative(root, file).split(path.sep);
  if (relative[0] === "assets") return IMMUTABLE_CACHE;
  if (file.endsWith(".html")) return REVALIDATE_CACHE;
  return SHORT_CACHE;
}

/**
 * Serves the .br/.gz files written at build time by scripts/precompress.ts, so
 * the server spends no request-time CPU compressing static bundles. Falls
 * through (to express.static) whenever the client does not accept an encoding,
 * the file type is not precompressed, or no variant exists on disk.
 */
export function precompressedStatic(root: string): RequestHandler {
  const base = path.resolve(root);
  return async (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    try {
      let requested = decodeURIComponent(req.path);
      if (requested.endsWith("/")) requested += "index.html";
      if (!PRECOMPRESSED_EXTENSIONS.has(path.extname(requested))) return next();

      const original = path.resolve(base, `.${requested}`);
      // The path comes from the request: never leave the static root.
      if (!original.startsWith(base + path.sep)) return next();

      // Prefer brotli whenever the client accepts it (browsers list
      // "gzip, deflate, br" with equal weight, and negotiating by the client's
      // listing order alone would pick the larger gzip every time).
      const encoding =
        req.acceptsEncodings("br") === "br"
          ? "br"
          : req.acceptsEncodings("gzip") === "gzip"
            ? "gzip"
            : undefined;
      if (!encoding) return next();
      const variant = `${original}${encoding === "br" ? ".br" : ".gz"}`;
      if (!(await stat(variant)).isFile()) return next();

      res.setHeader("Content-Encoding", encoding);
      res.vary("Accept-Encoding");
      res.setHeader("Cache-Control", cacheControlFor(base, original));
      res.type(path.extname(original));
      // `root` scopes sendFile's dotfile check to paths inside the static dir;
      // with an absolute path it would reject any deployment under e.g. ~/.app.
      res.sendFile(
        path.relative(base, variant),
        { root: base, dotfiles: "deny" },
        (error) => {
          if (!error) return;
          if (res.headersSent) return next(error);
          res.removeHeader("Content-Encoding");
          res.removeHeader("Content-Type");
          res.removeHeader("Cache-Control");
          next();
        },
      );
    } catch {
      // No variant on disk, malformed encoding in the URL, etc.: serve normally.
      next();
    }
  };
}

/** A separate factory allows production routing tests without starting a service. */
export function createProductionServer(distPath: string) {
  // Headers and (dynamic) compression are registered first so they cover /api,
  // static files and the SPA. Compression only applies to responses that are
  // not already encoded, i.e. small dynamic API payloads; static bundles are
  // precompressed at build time. Responses under 1 KB are left alone.
  const pre = Router();
  pre.use(compression({ brotli: { params: DYNAMIC_BROTLI_PARAMS } }));
  pre.use(securityHeaders());
  const app = createServer({ preRoutes: pre });
  const spaPath = path.resolve(distPath);
  app.use(precompressedStatic(spaPath));
  app.use(
    express.static(spaPath, {
      setHeaders(res, filePath) {
        res.setHeader("Cache-Control", cacheControlFor(spaPath, filePath));
      },
    }),
  );

  // Express 5 requires a named wildcard; braces include the root route.
  app.get("/{*path}", (req, res, next) => {
    // Missing assets must not be returned as HTML and then executed as scripts.
    // Dotfile paths (/.env, /.git/config, ...) are never SPA routes; answering
    // them with 200 HTML makes scanners report false positives.
    if (
      req.path.startsWith("/assets/") ||
      path.extname(req.path) ||
      /(^|\/)\./.test(req.path) ||
      !req.accepts("html")
    ) {
      res.status(404).json({ error: "Resource not found" });
      return;
    }
    res.setHeader("Cache-Control", REVALIDATE_CACHE);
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
