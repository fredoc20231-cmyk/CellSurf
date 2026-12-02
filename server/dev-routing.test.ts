import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServer, type ViteDevServer } from "vite";

let server: ViteDevServer;
let origin: string;
beforeAll(async () => {
  server = await createServer({
    configFile: path.resolve(process.cwd(), "vite.config.ts"),
    logLevel: "silent",
    server: { port: 0, host: "127.0.0.1", hmr: false, open: false },
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string")
    throw new Error("Vite test listener did not bind.");
  origin = `http://127.0.0.1:${address.port}`;
}, 20_000);
afterAll(async () => {
  await server?.close();
});

describe("Vite development serving boundaries", () => {
  it.each(["/", "/database", "/release", "/targets/FOLR1"])(
    "serves SPA entrypoint at %s",
    async (route) => {
      const response = await fetch(`${origin}${route}`, {
        headers: { Accept: "text/html" },
      });
      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).toContain("/client/App.tsx");
      expect(text).not.toContain("403 Restricted");
    },
  );
  it("serves the complete static route manifest", async () => {
    const response = await fetch(`${origin}/manus-routes.json`);
    expect(response.status).toBe(200);
    const document = await response.json();
    expect(document.routes).toContainEqual({
      path: "/release",
      title: "Reference release and quality",
    });
  });
  it("does not expose repository root configuration or backend source through @fs", async () => {
    for (const name of ["server/index.ts", "package.json", ".env.example"]) {
      const response = await fetch(
        `${origin}/@fs${path.resolve(process.cwd(), name)}`,
      );
      expect(response.status, name).toBe(403);
    }
  });
});
