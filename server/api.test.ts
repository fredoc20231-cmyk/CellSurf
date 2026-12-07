import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createServer } from "./index";
import { handleApiError } from "./api-error";
import { evidenceCatalog, profile } from "../shared/evidence";

// If a quarantined module is imported again, initialization must fail the suite.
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
const realFetch = globalThis.fetch;
const contact = {
  userName: "Test researcher",
  email: "researcher@example.invalid",
  comments: "Synthetic HTTP test only",
};

beforeAll(async () => {
  server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});
afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
});

function postContact(body: unknown, apiBase = base) {
  return fetch(`${apiBase}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
function mockEmailProvider(status: number) {
  const calls: Array<{ url: string; options?: RequestInit }> = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, options) => {
    if (String(input) === "https://api.resend.com/emails") {
      calls.push({ url: String(input), options });
      return new Response("provider fixture", { status });
    }
    return realFetch(input, options);
  });
  return calls;
}

describe("evidence API", () => {
  it("preserves the catalogue array and bundled profile payloads", async () => {
    const response = await fetch(`${base}/api/evidence`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data).toEqual(evidenceCatalog());
    expect(data.length).toBeGreaterThan(0);
  });

  it("normalizes lowercase symbols and encoded surrounding whitespace", async () => {
    const response = await fetch(`${base}/api/evidence/%20folr1%20`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(profile("FOLR1"));
  });

  it.each(["UNKNOWN_TEST_GENE", "__proto__", "constructor"])(
    "returns a null-measurement 404 profile for %s",
    async (gene) => {
      const response = await fetch(`${base}/api/evidence/${gene}`);
      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data).toEqual(profile(gene));
      expect(data.status).toBe("missing");
      expect(
        data.tissues.every(
          (tissue: { tpm: number | null }) => tissue.tpm === null,
        ),
      ).toBe(true);
      expect(data.all).toEqual({ n: 0, max: null, tau: null });
    },
  );

  it.each(["%20", "FOLR1%2Fbad", "a".repeat(65)])(
    "rejects invalid gene path %s",
    async (gene) => {
      const response = await fetch(`${base}/api/evidence/${gene}`);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "INVALID_GENE" });
    },
  );

  it("handles invalid percent encoding as safe JSON", async () => {
    const response = await fetch(`${base}/api/evidence/%E0%A4%A`);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Malformed request",
      code: "BAD_REQUEST",
    });
  });
});

describe("API boundaries", () => {
  it("exposes a health check without claiming scientific validation", async () => {
    const response = await fetch(`${base}/api/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "ok",
      service: "cellsurf-evidence",
      evidence: "bundled_reference",
      legacyAnalysis: "quarantined",
    });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-powered-by")).toBeNull();
  });

  it.each([
    ["GET", "/api/targets"],
    ["GET", "/API/TARGETS/FOLR1/expression"],
    ["POST", "/api/refresh-data"],
    ["POST", "/api/learning/predictions"],
    ["POST", "/api/surface-explorer/download"],
    ["OPTIONS", "/api/targets"],
  ])(
    "quarantines %s %s before legacy imports or body processing",
    async (method, route) => {
      const response = await fetch(base + route, {
        method,
        ...(method === "POST"
          ? {
              body: "{invalid",
              headers: { "Content-Type": "application/json" },
            }
          : {}),
      });
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({
        status: "unavailable",
        reason: "Legacy unvalidated analysis quarantined; use /api/evidence.",
      });
    },
  );

  it.each([
    "/api",
    "/api/",
    "/api/not-real",
    "/API/not-real",
    "/api/targets-extra",
  ])("returns JSON 404 for unknown %s", async (route) => {
    const response = await fetch(base + route, {
      headers: { Accept: "text/html" },
    });
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({
      error: "API endpoint not found",
      code: "API_NOT_FOUND",
    });
  });

  it("returns JSON 404 for unsupported API methods", async () => {
    const response = await fetch(`${base}/api/evidence`, { method: "DELETE" });
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ code: "API_NOT_FOUND" });
  });
});

describe("request safety and contact delivery", () => {
  it("rejects malformed JSON without echoing its content", async () => {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"secret-test":"private"',
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Malformed request",
      code: "BAD_REQUEST",
    });
  });

  it.each([
    null,
    [],
    {},
    { ...contact, email: 12 },
    { ...contact, userName: " " },
    { ...contact, comments: {} },
    { ...contact, phone: [] },
    { ...contact, userName: "bad\r\nheader" },
    { ...contact, comments: "a".repeat(10001) },
  ])("rejects invalid contact fixture %#", async (body) => {
    const response = await postContact(body);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBeTypeOf("string");
  });

  it("rejects unsupported contact media types", async () => {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      body: "name=data",
    });
    expect(response.status).toBe(415);
    expect(await response.json()).toMatchObject({
      code: "UNSUPPORTED_MEDIA_TYPE",
    });
  });

  it("bounds request bodies", async () => {
    const response = await postContact({
      ...contact,
      comments: "x".repeat(40_000),
    });
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  });

  it("bounds form parameter counts", async () => {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: Array.from({ length: 21 }, (_, i) => `field${i}=x`).join("&"),
    });
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  });

  it("rejects compressed bodies rather than allowing decompression abuse", async () => {
    const response = await fetch(`${base}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Encoding": "gzip",
      },
      body: "fixture",
    });
    expect(response.status).toBe(415);
    expect(await response.json()).toMatchObject({
      code: "UNSUPPORTED_ENCODING",
    });
  });

  it("truthfully reports unconfigured delivery without contacting any provider", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("RESEND_FROM", "");
    const calls = mockEmailProvider(200);
    const response = await postContact(contact);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      code: "CONTACT_UNAVAILABLE",
    });
    expect(calls).toHaveLength(0);
  });

  it("never falls back to a built-in recipient when none is configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "synthetic-test-key");
    vi.stubEnv("RESEND_FROM", "test@example.invalid");
    vi.stubEnv("CONTACT_SUPPORT_EMAIL", "");
    const calls = mockEmailProvider(200);
    const response = await postContact(contact);
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      code: "CONTACT_UNAVAILABLE",
    });
    // Nothing may be sent to any address when the recipient is unset.
    expect(calls).toHaveLength(0);
  });

  it("rejects a malformed configured recipient instead of sending", async () => {
    vi.stubEnv("RESEND_API_KEY", "synthetic-test-key");
    vi.stubEnv("RESEND_FROM", "test@example.invalid");
    vi.stubEnv("CONTACT_SUPPORT_EMAIL", "not-an-email");
    const calls = mockEmailProvider(200);
    const response = await postContact(contact);
    expect(response.status).toBe(503);
    expect(calls).toHaveLength(0);
  });

  it("does not claim delivery on provider failure", async () => {
    vi.stubEnv("RESEND_API_KEY", "synthetic-test-key");
    vi.stubEnv("RESEND_FROM", "test@example.invalid");
    vi.stubEnv("CONTACT_SUPPORT_EMAIL", "support@example.invalid");
    const calls = mockEmailProvider(500);
    const response = await postContact(contact);
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({
      code: "CONTACT_DELIVERY_FAILED",
    });
    expect(calls).toHaveLength(1);
  });

  it("sends only to support with a verified provider response and bounds attempts", async () => {
    vi.stubEnv("RESEND_API_KEY", "synthetic-test-key");
    vi.stubEnv("RESEND_FROM", "test@example.invalid");
    vi.stubEnv("CONTACT_SUPPORT_EMAIL", "support@example.invalid");
    const calls = mockEmailProvider(200);
    const local = createServer().listen(0, "127.0.0.1");
    await once(local, "listening");
    const localBase = `http://127.0.0.1:${(local.address() as AddressInfo).port}`;
    try {
      for (let i = 0; i < 5; i++) {
        const response = await postContact(
          { ...contact, userName: "  Test researcher  " },
          localBase,
        );
        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({ success: true });
      }
      const blocked = await postContact(contact, localBase);
      expect(blocked.status).toBe(429);
      expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
      expect(await blocked.json()).toMatchObject({ code: "RATE_LIMITED" });
      expect(calls).toHaveLength(5);
      const payload = JSON.parse(calls[0].options!.body as string);
      expect(payload).toMatchObject({
        to: "support@example.invalid",
        reply_to: contact.email,
      });
      expect(payload.subject).toBe(
        "CellSurf Support Request from Test researcher",
      );
      expect(payload.html).toBeUndefined();
      expect(calls[0].options!.signal).toBeInstanceOf(AbortSignal);
    } finally {
      await new Promise<void>((resolve) => {
        local.close(() => resolve());
        local.closeAllConnections();
      });
    }
  });

  it("redacts unexpected internal error details", async () => {
    const logger = vi.spyOn(console, "error").mockImplementation(() => {});
    const app = express();
    app.get("/api/test", () => {
      throw new Error("private synthetic secret");
    });
    app.use(handleApiError);
    const local = app.listen(0, "127.0.0.1");
    await once(local, "listening");
    try {
      const response = await fetch(
        `http://127.0.0.1:${(local.address() as AddressInfo).port}/api/test`,
      );
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: "Internal server error",
        code: "INTERNAL_ERROR",
      });
      expect(JSON.stringify(logger.mock.calls)).not.toContain(
        "private synthetic secret",
      );
    } finally {
      await new Promise<void>((resolve) => {
        local.close(() => resolve());
        local.closeAllConnections();
      });
    }
  });
});

describe("CellChat runner boundary", () => {
  it("reports unconfigured runtime without manufacturing output", async () => {
    vi.stubEnv("CELLSURF_CELLCHAT_ENABLED", "0");
    const status = await fetch(base + "/api/cellchat/status");
    expect(await status.json()).toEqual({
      configured: false,
      engine: "CellChat",
      runtimeVerified: false,
    });
    const response = await fetch(base + "/api/cellchat/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    expect(response.status).toBe(503);
    expect(await response.json()).not.toHaveProperty("edges");
  });
  it("rejects unauthorized runner requests before processing uploaded data", async () => {
    vi.stubEnv("CELLSURF_CELLCHAT_ENABLED", "1");
    vi.stubEnv(
      "CELLSURF_CELLCHAT_TOKEN",
      "test-token-not-a-real-secret-0123456789",
    );
    const response = await fetch(base + "/api/cellchat/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid",
    });
    expect(response.status).toBe(401);
  });
});
