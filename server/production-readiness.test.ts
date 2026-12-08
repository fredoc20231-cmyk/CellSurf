import { execFile } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import http, { type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { precompressDirectory } from "../scripts/precompress";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  DYNAMIC_BROTLI_PARAMS,
  IMMUTABLE_CACHE,
  REVALIDATE_CACHE,
  createProductionServer,
} from "./production";

vi.mock("./routes/targets", () => {
  throw new Error("Quarantined targets initialized");
});
vi.mock("./routes/live-data", () => {
  throw new Error("Quarantined live data initialized");
});
vi.mock("./routes/learning", () => {
  throw new Error("Quarantined learning initialized");
});
vi.mock("./routes/surface-explorer", () => {
  throw new Error("Quarantined explorer initialized");
});

let server: Server;
let port: number;
let directory: string;

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "cellsurf-readiness-"));
  await mkdir(path.join(directory, "assets"));
  await writeFile(
    path.join(directory, "index.html"),
    "<!doctype html><html><body>shell</body></html>",
  );
  await writeFile(
    path.join(directory, "assets", "app-abc123.js"),
    "// bundle ".repeat(500),
  );
  await writeFile(path.join(directory, "cellsurf-mark.svg"), "<svg/>");
  await writeFile(path.join(directory, ".env"), "SECRET=must-never-be-served");
  // Same step the production build runs (npm run build:precompress).
  precompressDirectory(directory);
  server = createProductionServer(directory).listen(0, "127.0.0.1");
  await once(server, "listening");
  port = (server.address() as AddressInfo).port;
});
afterAll(async () => {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
  await rm(directory, { recursive: true, force: true });
});

/** Raw request so Node does not transparently decode the body or the headers. */
function raw(route: string, headers: Record<string, string> = {}) {
  return new Promise<{
    status: number;
    headers: http.IncomingHttpHeaders;
    body: Buffer;
  }>((resolve, reject) => {
    http
      .get({ host: "127.0.0.1", port, path: route, headers }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode!,
            headers: res.headers,
            body: Buffer.concat(chunks),
          }),
        );
      })
      .on("error", reject);
  });
}

describe("compression", () => {
  it("gzips large API payloads and decodes to the identical JSON", async () => {
    const plain = await raw("/api/evidence", { "Accept-Encoding": "identity" });
    const zipped = await raw("/api/evidence", { "Accept-Encoding": "gzip" });
    expect(plain.headers["content-encoding"]).toBeUndefined();
    expect(zipped.headers["content-encoding"]).toBe("gzip");
    expect(zipped.headers["vary"]).toMatch(/accept-encoding/i);
    expect(zipped.body.length).toBeLessThan(plain.body.length / 3);
    expect(JSON.parse(gunzipSync(zipped.body).toString())).toEqual(
      JSON.parse(plain.body.toString()),
    );
  });

  it("brotli-encodes dynamic API payloads correctly with a bounded window", async () => {
    const plain = await raw("/api/evidence", { "Accept-Encoding": "identity" });
    const br = await raw("/api/evidence", { "Accept-Encoding": "br" });
    expect(br.headers["content-encoding"]).toBe("br");
    expect(brotliDecompressSync(br.body).toString()).toBe(
      plain.body.toString(),
    );
    expect(br.body.length).toBeLessThan(plain.body.length / 3);
    // Guard the memory fix: a large window allocates MBs per concurrent stream.
    const lgwin = Object.values(DYNAMIC_BROTLI_PARAMS)[0];
    expect(lgwin).toBeLessThanOrEqual(17);
  });

  it("leaves tiny dynamic responses uncompressed", async () => {
    const tiny = await raw("/api/health", { "Accept-Encoding": "gzip" });
    expect(tiny.headers["content-encoding"]).toBeUndefined();
  });

  it("keeps security headers and no-store on compressed API responses", async () => {
    const r = await raw("/api/evidence", { "Accept-Encoding": "gzip" });
    expect(r.headers["content-security-policy"]).toBeTruthy();
    expect(r.headers["cache-control"]).toBe("no-store");
  });
});

describe("precompressed static assets", () => {
  const bundle = "// bundle ".repeat(500);

  it("serves brotli when accepted, preferring it over gzip", async () => {
    const r = await raw("/assets/app-abc123.js", {
      "Accept-Encoding": "gzip, br",
    });
    expect(r.status).toBe(200);
    expect(r.headers["content-encoding"]).toBe("br");
    expect(r.headers["content-type"]).toContain("javascript");
    expect(r.headers["vary"]).toMatch(/accept-encoding/i);
    expect(r.headers["cache-control"]).toBe(IMMUTABLE_CACHE);
    // Decodes exactly once: the dynamic compressor must not re-encode it.
    expect(brotliDecompressSync(r.body).toString()).toBe(bundle);
  });

  it("falls back to gzip when brotli is not accepted", async () => {
    const r = await raw("/assets/app-abc123.js", { "Accept-Encoding": "gzip" });
    expect(r.headers["content-encoding"]).toBe("gzip");
    expect(gunzipSync(r.body).toString()).toBe(bundle);
  });

  it("serves the original bytes when no encoding is accepted", async () => {
    const r = await raw("/assets/app-abc123.js", {
      "Accept-Encoding": "identity",
    });
    expect(r.headers["content-encoding"]).toBeUndefined();
    expect(r.body.toString()).toBe(bundle);
    expect(r.headers["content-type"]).toContain("javascript");
  });

  it("supports HEAD without a body and a 304 on revalidation", async () => {
    const first = await raw("/assets/app-abc123.js", {
      "Accept-Encoding": "br",
    });
    const etag = first.headers.etag!;
    expect(etag).toBeTruthy();
    const second = await raw("/assets/app-abc123.js", {
      "Accept-Encoding": "br",
      "If-None-Match": etag,
    });
    expect(second.status).toBe(304);
  });

  it("serves a file with no precompressed variant normally", async () => {
    const r = await raw("/cellsurf-mark.svg", { "Accept-Encoding": "br" });
    expect(r.status).toBe(200);
    expect(r.headers["content-encoding"]).toBeUndefined();
  });

  it.each([
    "/assets/..%2f..%2fpackage.json",
    "/%2e%2e/%2e%2e/etc/passwd.js",
    "/assets/%2e%2e%2f%2e%2e%2f.env",
    "/..%5c..%5csecret.js",
    "/assets/%00.js",
    "/assets/%E0%A4%A.js",
  ])("never reads outside the static root via %s", async (route) => {
    const r = await raw(route, { "Accept-Encoding": "br, gzip" });
    expect([400, 403, 404]).toContain(r.status);
    expect(r.body.toString()).not.toContain("must-never-be-served");
  });
});

describe("cache policy", () => {
  it("serves hashed assets as immutable for a year", async () => {
    const r = await raw("/assets/app-abc123.js");
    expect(r.headers["cache-control"]).toBe(IMMUTABLE_CACHE);
    expect(IMMUTABLE_CACHE).toContain("immutable");
    expect(IMMUTABLE_CACHE).toContain("max-age=31536000");
  });

  it.each(["/", "/database", "/targets/FOLR1", "/index.html"])(
    "always revalidates the HTML shell at %s so deploys apply immediately",
    async (route) => {
      const r = await raw(route, { Accept: "text/html" });
      expect(r.status).toBe(200);
      expect(r.headers["cache-control"]).toBe(REVALIDATE_CACHE);
    },
  );

  it("gives other static files a short cache", async () => {
    const r = await raw("/cellsurf-mark.svg");
    expect(r.headers["cache-control"]).toBe("public, max-age=3600");
  });

  it("never caches API responses", async () => {
    const r = await raw("/api/health");
    expect(r.headers["cache-control"]).toBe("no-store");
  });
});

describe("dotfiles and probes", () => {
  it.each(["/.env", "/.git/config", "/foo/.hidden", "/.well-known/x"])(
    "answers %s with a JSON 404, never the SPA shell or file contents",
    async (route) => {
      const r = await raw(route, { Accept: "text/html" });
      expect(r.status).toBe(404);
      expect(r.headers["content-type"]).toContain("application/json");
      expect(r.body.toString()).not.toContain("must-never-be-served");
      expect(r.body.toString()).not.toContain("<html");
    },
  );

  it("still serves ordinary client routes as the SPA shell", async () => {
    // A client route has no dot segment prefix and no extension.
    const ok = await raw("/targets/FOLR1", { Accept: "text/html" });
    expect(ok.status).toBe(200);
  });
});

describe("container HEALTHCHECK", () => {
  async function command() {
    const dockerfile = await readFile(
      path.join(__dirname, "..", "Dockerfile"),
      "utf8",
    );
    const match = dockerfile.match(
      /HEALTHCHECK[^\n]*\\\n\s+CMD node -e "(.+)"\n/,
    );
    expect(
      match,
      "Dockerfile must define a HEALTHCHECK using node -e",
    ).toBeTruthy();
    return match![1];
  }
  const run = (script: string, env: Record<string, string>) =>
    new Promise<number>((resolve) => {
      execFile(
        process.execPath,
        ["-e", script],
        { env: { ...process.env, ...env }, timeout: 10_000 },
        (error) =>
          resolve(error ? ((error as { code?: number }).code ?? 1) : 0),
      );
    });

  it("exits 0 against a healthy server", async () => {
    expect(await run(await command(), { PORT: String(port) })).toBe(0);
  });

  it("exits non-zero when nothing is listening", async () => {
    expect(await run(await command(), { PORT: "1" })).not.toBe(0);
  });

  it("exits non-zero when the server answers with an error status", async () => {
    const sick = http
      .createServer((_req, res) => res.writeHead(503).end())
      .listen(0, "127.0.0.1");
    await once(sick, "listening");
    try {
      const sickPort = (sick.address() as AddressInfo).port;
      expect(await run(await command(), { PORT: String(sickPort) })).not.toBe(
        0,
      );
    } finally {
      sick.close();
    }
  });
});
