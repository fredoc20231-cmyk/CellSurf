import { once } from "node:events";
import {
  chmod,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { handler } from "../netlify/functions/api";
import { createServer } from "./index";
import { createProductionServer } from "./production";
import { cellChatTimeoutMs } from "./routes/cellchat";
import {
  CONTENT_SECURITY_POLICY,
  isCrossOriginWrite,
  PERMISSIONS_POLICY,
  STRICT_TRANSPORT_SECURITY,
  parseTrustProxy,
  resolveCspMode,
} from "./security";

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

const realFetch = globalThis.fetch;

async function listen(app: ReturnType<typeof createServer>) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    server,
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  };
}
async function close(server: Server) {
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("production security headers", () => {
  let server: Server;
  let base: string;
  let directory: string;

  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), "cellsurf-security-test-"));
    await mkdir(path.join(directory, "assets"));
    await writeFile(path.join(directory, "index.html"), "<!doctype html>");
    await writeFile(path.join(directory, "assets", "a.js"), "// fixture");
    ({ server, base } = await listen(createProductionServer(directory)));
  });
  afterAll(async () => {
    await close(server);
    await rm(directory, { recursive: true, force: true });
  });

  it.each([
    ["the SPA shell", "/", 200],
    ["a client route", "/database", 200],
    ["a static asset", "/assets/a.js", 200],
    ["an API response", "/api/health", 200],
    ["a JSON 404 for a missing asset", "/assets/missing.js", 404],
    ["a JSON 404 for an unknown API route", "/api/nope", 404],
  ])("sets the full header set on %s", async (_label, route, status) => {
    const response = await fetch(base + route);
    expect(response.status).toBe(status);
    expect(response.headers.get("content-security-policy")).toBe(
      CONTENT_SECURITY_POLICY,
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("permissions-policy")).toBe(PERMISSIONS_POLICY);
    expect(response.headers.get("cross-origin-opener-policy")).toBe(
      "same-origin",
    );
    expect(response.headers.get("strict-transport-security")).toBe(
      STRICT_TRANSPORT_SECURITY,
    );
    expect(response.headers.get("x-powered-by")).toBeNull();
    await response.arrayBuffer();
  });

  it("can run in report-only mode without enforcing", async () => {
    vi.stubEnv("CELLSURF_CSP_MODE", "report-only");
    const local = await listen(createProductionServer(directory));
    try {
      const response = await fetch(local.base + "/");
      expect(response.headers.get("content-security-policy")).toBeNull();
      expect(response.headers.get("content-security-policy-report-only")).toBe(
        CONTENT_SECURITY_POLICY,
      );
      await response.arrayBuffer();
    } finally {
      await close(local.server);
    }
  });
});

describe("Content-Security-Policy invariants", () => {
  const directives = Object.fromEntries(
    CONTENT_SECURITY_POLICY.split(";").map((part) => {
      const [name, ...values] = part.trim().split(/\s+/);
      return [name, values];
    }),
  );

  it("keeps scripts strict and forbids framing, plugins and base hijacking", () => {
    expect(directives["script-src"]).toEqual(["'self'"]);
    expect(CONTENT_SECURITY_POLICY).not.toContain("unsafe-eval");
    expect(directives["frame-ancestors"]).toEqual(["'none'"]);
    expect(directives["object-src"]).toEqual(["'none'"]);
    expect(directives["base-uri"]).toEqual(["'self'"]);
    expect(directives["form-action"]).toEqual(["'self'"]);
  });

  it("only lets the page talk to its own origin (local data stays local)", () => {
    expect(directives["connect-src"]).toEqual(["'self'"]);
  });

  it("allows no third-party origins other than the two Google Fonts hosts", () => {
    const origins = CONTENT_SECURITY_POLICY.match(/https?:\/\/[^\s;]+/g) ?? [];
    expect(origins.sort()).toEqual([
      "https://fonts.googleapis.com",
      "https://fonts.gstatic.com",
    ]);
  });

  it("validates the CSP mode setting", () => {
    expect(resolveCspMode(undefined)).toBe("enforce");
    expect(resolveCspMode("")).toBe("enforce");
    expect(resolveCspMode("report-only")).toBe("report-only");
    expect(() => resolveCspMode("off")).toThrow(/CELLSURF_CSP_MODE/);
  });

  it("matches the headers declared for Netlify static hosting", async () => {
    const toml = await readFile(
      path.join(__dirname, "..", "netlify.toml"),
      "utf8",
    );
    const value = (name: string) =>
      toml.match(new RegExp(`^\\s*${name} = "(.*)"$`, "m"))?.[1];
    expect(value("Content-Security-Policy")).toBe(CONTENT_SECURITY_POLICY);
    expect(value("Permissions-Policy")).toBe(PERMISSIONS_POLICY);
    expect(value("Strict-Transport-Security")).toBe(STRICT_TRANSPORT_SECURITY);
    expect(value("X-Frame-Options")).toBe("DENY");
    expect(value("X-Content-Type-Options")).toBe("nosniff");
    expect(value("Referrer-Policy")).toBe("no-referrer");
    expect(value("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });

  it("caches hashed assets on Netlify exactly like the Node server", async () => {
    const { IMMUTABLE_CACHE } = await import("./production");
    const toml = await readFile(
      path.join(__dirname, "..", "netlify.toml"),
      "utf8",
    );
    const block = toml.match(
      /for = "\/assets\/\*"\s+\[headers\.values\]\s+Cache-Control = "(.*)"/,
    );
    expect(block?.[1]).toBe(IMMUTABLE_CACHE);
  });
});

describe("TRUST_PROXY parsing", () => {
  it("trusts nothing by default", () => {
    expect(parseTrustProxy(undefined)).toBeUndefined();
    expect(parseTrustProxy("")).toBeUndefined();
    expect(parseTrustProxy("  ")).toBeUndefined();
    expect(parseTrustProxy("0")).toBeUndefined();
    expect(parseTrustProxy("false")).toBeUndefined();
  });
  it("accepts hop counts, names and address lists", () => {
    expect(parseTrustProxy("1")).toBe(1);
    expect(parseTrustProxy(" 2 ")).toBe(2);
    expect(parseTrustProxy("loopback")).toBe("loopback");
    expect(parseTrustProxy("10.0.0.0/8, 192.168.0.1")).toBe(
      "10.0.0.0/8, 192.168.0.1",
    );
  });
  it.each(["true", "TRUE", "yes", "on", "*"])(
    "refuses %s because it trusts spoofable X-Forwarded-For",
    (value) => {
      expect(() => parseTrustProxy(value)).toThrow(/spoofable/);
    },
  );
  it("rejects absurd hop counts", () => {
    expect(() => parseTrustProxy("11")).toThrow(/between 1 and 10/);
    expect(() => parseTrustProxy("99999999999999999999")).toThrow();
  });
});

describe("per-client contact limiting behind a proxy", () => {
  const contact = {
    userName: "Test researcher",
    email: "researcher@example.invalid",
    comments: "Synthetic HTTP test only",
  };
  function configureProvider() {
    vi.stubEnv("RESEND_API_KEY", "synthetic-test-key");
    vi.stubEnv("RESEND_FROM", "test@example.invalid");
    vi.stubEnv("CONTACT_SUPPORT_EMAIL", "support@example.invalid");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) =>
      String(input) === "https://api.resend.com/emails"
        ? new Response("fixture", { status: 200 })
        : realFetch(input, init),
    );
  }
  async function post(base: string, forwardedFor: string) {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": forwardedFor,
      },
      body: JSON.stringify(contact),
    });
    await response.arrayBuffer();
    return response.status;
  }

  it("ignores X-Forwarded-For when no proxy is trusted (one shared bucket)", async () => {
    configureProvider();
    const { server, base } = await listen(createServer());
    try {
      const statuses = [];
      for (let i = 0; i < 6; i++)
        statuses.push(await post(base, `203.0.113.${i}`));
      // A client cannot dodge the limit by inventing forwarded addresses.
      expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    } finally {
      await close(server);
    }
  });

  it("separates real clients when one proxy hop is trusted", async () => {
    configureProvider();
    vi.stubEnv("TRUST_PROXY", "1");
    const { server, base } = await listen(createServer());
    try {
      const statuses = [];
      for (let i = 0; i < 7; i++)
        statuses.push(await post(base, `203.0.113.${i}`));
      expect(statuses.every((status) => status === 200)).toBe(true);
    } finally {
      await close(server);
    }
  });

  it("still cannot be spoofed by prepending forged addresses", async () => {
    configureProvider();
    vi.stubEnv("TRUST_PROXY", "1");
    const { server, base } = await listen(createServer());
    try {
      const statuses = [];
      // The trusted proxy appends the true client (198.51.100.9) last; a
      // client-forged leftmost entry must not create a fresh bucket.
      for (let i = 0; i < 6; i++)
        statuses.push(await post(base, `203.0.113.${i}, 198.51.100.9`));
      expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
    } finally {
      await close(server);
    }
  });

  it("fails fast on an unsafe TRUST_PROXY value", () => {
    vi.stubEnv("TRUST_PROXY", "true");
    expect(() => createServer()).toThrow(/spoofable/);
  });
});

describe("CORS is read-only", () => {
  it("rejects simple cross-origin form submissions before contact delivery", async () => {
    const { server, base } = await listen(createServer());
    try {
      const response = await fetch(`${base}/api/contact`, {
        method: "POST",
        headers: {
          Origin: "https://example.invalid",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "userName=Test&email=test%40example.invalid&comments=Hello",
      });
      expect(response.status).toBe(403);
      expect((await response.json()).code).toBe("ORIGIN_FORBIDDEN");
    } finally {
      await close(server);
    }
  });

  it("lets other origins read public data but not POST", async () => {
    const { server, base } = await listen(createServer());
    try {
      const read = await fetch(`${base}/api/evidence`, {
        headers: { Origin: "https://example.invalid" },
      });
      expect(read.headers.get("access-control-allow-origin")).toBe("*");
      await read.arrayBuffer();

      const preflight = await fetch(`${base}/api/contact`, {
        method: "OPTIONS",
        headers: {
          Origin: "https://example.invalid",
          "Access-Control-Request-Method": "POST",
        },
      });
      const allowed = (
        preflight.headers.get("access-control-allow-methods") ?? ""
      ).split(",");
      expect(allowed).toEqual(["GET", "HEAD"]);
      expect(allowed).not.toContain("POST");
      await preflight.arrayBuffer();
    } finally {
      await close(server);
    }
  });
});

describe("serverless boundary for the CellChat runner", () => {
  it("answers 503 on the Netlify adapter even when the runner is enabled by env", async () => {
    vi.stubEnv("CELLSURF_CELLCHAT_ENABLED", "1");
    vi.stubEnv("CELLSURF_CELLCHAT_TOKEN", "x".repeat(40));
    for (const [method, route] of [
      ["GET", "/api/cellchat/status"],
      ["POST", "/api/cellchat/run"],
    ] as const) {
      const response = (await handler(
        {
          path: route,
          httpMethod: method,
          body: method === "POST" ? "{}" : null,
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + "x".repeat(40),
          },
          isBase64Encoded: false,
          requestContext: { identity: { sourceIp: "127.0.0.1" } },
          queryStringParameters: null,
        },
        {},
      )) as { statusCode: number; body: string };
      expect(response.statusCode).toBe(503);
      expect(JSON.parse(response.body)).toMatchObject({
        code: "CELLCHAT_UNAVAILABLE",
      });
    }
  });

  it("keeps the runner available on a plain Node server (unchanged default)", async () => {
    vi.stubEnv("CELLSURF_CELLCHAT_ENABLED", "1");
    vi.stubEnv("CELLSURF_CELLCHAT_TOKEN", "x".repeat(40));
    const { server, base } = await listen(createServer());
    try {
      const response = await fetch(`${base}/api/cellchat/status`);
      expect(await response.json()).toMatchObject({ configured: true });
    } finally {
      await close(server);
    }
  });
});

describe("CellChat runner process control", () => {
  it("clamps the run timeout so it can only be lowered", () => {
    expect(cellChatTimeoutMs(undefined)).toBe(300_000);
    expect(cellChatTimeoutMs("")).toBe(300_000);
    expect(cellChatTimeoutMs("abc")).toBe(300_000);
    expect(cellChatTimeoutMs("-5")).toBe(300_000);
    expect(cellChatTimeoutMs("1500")).toBe(1500);
    expect(cellChatTimeoutMs("99999999")).toBe(300_000);
  });

  const validInput = {
    species: "human",
    minCells: 10,
    genes: ["G1", "G2"],
    cells: Array.from({ length: 20 }, (_, i) => `cell${i}`),
    groups: Array.from({ length: 20 }, (_, i) => (i < 10 ? "A" : "B")),
    expression: [
      Array.from({ length: 20 }, (_, i) => i + 1),
      Array.from({ length: 20 }, (_, i) => (i % 3) + 1),
    ],
  };

  it.skipIf(process.platform === "win32")(
    "kills the whole process group on timeout, including grandchildren",
    async () => {
      const work = await mkdtemp(path.join(tmpdir(), "cellsurf-runner-test-"));
      const bin = path.join(work, "bin");
      await mkdir(bin);
      // Stand-in for Rscript: starts a long-lived grandchild, records its pid,
      // then blocks. Killing only the direct child would orphan the sleeper.
      await writeFile(
        path.join(bin, "Rscript"),
        '#!/bin/sh\nsleep 120 &\necho $! > "$HOME/grandchild.pid"\nwait\n',
      );
      await chmod(path.join(bin, "Rscript"), 0o755);

      vi.stubEnv("PATH", `${bin}:${process.env.PATH}`);
      vi.stubEnv("HOME", work);
      vi.stubEnv("CELLSURF_CELLCHAT_ENABLED", "1");
      vi.stubEnv("CELLSURF_CELLCHAT_TOKEN", "t".repeat(40));
      vi.stubEnv("CELLSURF_CELLCHAT_TIMEOUT_MS", "1500");

      const { server, base } = await listen(createServer());
      let grandchild: number | undefined;
      try {
        const response = await fetch(`${base}/api/cellchat/run`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + "t".repeat(40),
          },
          body: JSON.stringify(validInput),
        });
        expect(response.status).toBe(503);
        expect(await response.json()).not.toHaveProperty("edges");

        grandchild = Number(
          (await readFile(path.join(work, "grandchild.pid"), "utf8")).trim(),
        );
        expect(Number.isInteger(grandchild) && grandchild > 1).toBe(true);

        const alive = () => {
          try {
            process.kill(grandchild!, 0);
            return true;
          } catch {
            return false;
          }
        };
        const deadline = Date.now() + 3000;
        while (alive() && Date.now() < deadline)
          await new Promise((r) => setTimeout(r, 50));
        expect(alive()).toBe(false);
      } finally {
        if (grandchild) {
          try {
            process.kill(grandchild, "SIGKILL");
          } catch {
            /* already gone */
          }
        }
        await close(server);
        await rm(work, { recursive: true, force: true });
      }
    },
    20_000,
  );
});

describe("proxy-safe cross-origin writes", () => {
  const host = "cellsurf.example";
  it.each([
    ["https://cellsurf.example", "http", "same-origin", false],
    ["https://cellsurf.example", "https", undefined, false],
    ["http://cellsurf.example", "http", undefined, false],
    ["https://cellsurf.example", "http", undefined, true],
    ["http://cellsurf.example", "https", "same-origin", true],
    ["https://evil.example", "http", "same-origin", true],
    ["https://cellsurf.example:8443", "https", undefined, true],
    ["https://cellsurf.example", "https", "cross-site", true],
    ["https://cellsurf.example", "https", "same-site", true],
    ["null", "http", undefined, true],
    ["not a URL", "https", undefined, true],
    ["ftp://cellsurf.example", "https", undefined, true],
    ["https://cellsurf.example/path", "https", undefined, true],
    ["https://user@cellsurf.example", "https", undefined, true],
    [undefined, "http", undefined, false],
  ] as const)("origin %s protocol %s fetch site %s", (origin, protocol, secFetchSite, blocked) => {
    expect(isCrossOriginWrite({origin, host, protocol, secFetchSite})).toBe(blocked);
  });
  it("allows a legitimate HTTPS contact POST through a TLS proxy", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const {server, base} = await listen(createServer());
    try {
      const response = await fetch(base + "/api/contact", {
        method: "POST",
        headers: {"Content-Type": "application/json", Origin: base.replace("http:", "https:"), "Sec-Fetch-Site": "same-origin"},
        body: JSON.stringify({userName:"a",email:"a@b.co",comments:"x"}),
      });
      expect(response.status).toBe(503);
    } finally { await close(server); }
  });
});
