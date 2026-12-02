import { once } from "node:events";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createProductionServer } from "./production";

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
let base: string;
let directory: string;
const html = "<!doctype html><html><body>synthetic SPA fixture</body></html>";

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "cellsurf-production-test-"));
  await mkdir(path.join(directory, "assets"));
  await writeFile(path.join(directory, "index.html"), html);
  await writeFile(
    path.join(directory, "assets", "fixture.js"),
    "// synthetic asset",
  );
  server = createProductionServer(directory).listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
  await rm(directory, { recursive: true, force: true });
});

describe("production HTTP application", () => {
  it.each(["/", "/evidence", "/evidence/workspace"])(
    "serves the SPA for %s using an Express 5 compatible wildcard",
    async (route) => {
      const response = await fetch(base + route, {
        headers: { Accept: "text/html" },
      });
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(html);
    },
  );

  it.each(["/api", "/api/missing", "/api/health/missing"])(
    "never returns the SPA for unknown API %s",
    async (route) => {
      const response = await fetch(base + route, {
        headers: { Accept: "text/html" },
      });
      expect(response.status).toBe(404);
      expect(await response.json()).toMatchObject({ code: "API_NOT_FOUND" });
    },
  );

  it("serves existing static assets", async () => {
    const response = await fetch(`${base}/assets/fixture.js`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("// synthetic asset");
  });

  it.each(["/assets/missing.js", "/missing.css", "/assets/missing"])(
    "does not mask missing resource %s with HTML",
    async (route) => {
      const response = await fetch(base + route);
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: "Resource not found" });
    },
  );

  it("returns JSON health and quarantine responses in production", async () => {
    const health = await fetch(`${base}/api/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({
      status: "ok",
      legacyAnalysis: "quarantined",
    });
    const quarantine = await fetch(`${base}/api/targets`);
    expect(quarantine.status).toBe(503);
    expect(await quarantine.json()).toMatchObject({ status: "unavailable" });
  });
});
