import { describe, expect, it, vi } from "vitest";
import { handler, normalizeApiPath } from "../netlify/functions/api";
import { profile } from "../shared/evidence";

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

interface FunctionResponse {
  statusCode: number;
  body: string;
  headers: Record<string, string>;
  isBase64Encoded: boolean;
}
async function invoke(
  path: string,
  method = "GET",
  body: string | null = null,
) {
  return (await handler(
    {
      path,
      httpMethod: method,
      body,
      headers: { "Content-Type": "application/json" },
      isBase64Encoded: false,
      requestContext: { identity: { sourceIp: "127.0.0.1" } },
      queryStringParameters: { source: "synthetic fixture" },
    },
    {},
  )) as FunctionResponse;
}
function payload(response: FunctionResponse) {
  return JSON.parse(
    response.isBase64Encoded
      ? Buffer.from(response.body, "base64").toString("utf8")
      : response.body,
  );
}

describe("Netlify function routing", () => {
  it.each([
    ["/.netlify/functions/api", "/api"],
    ["/.netlify/functions/api/health", "/api/health"],
    [
      "/.netlify/functions/api/evidence/%20folr1%20",
      "/api/evidence/%20folr1%20",
    ],
    ["/.netlify/functions/api/api/evidence/FOLR1", "/api/evidence/FOLR1"],
    ["/api/evidence/FOLR1", "/api/evidence/FOLR1"],
    [
      "/.netlify/functions/api-extra/health",
      "/.netlify/functions/api-extra/health",
    ],
  ])("normalizes only the exact function mount %s", (input, expected) => {
    expect(normalizeApiPath(input)).toBe(expected);
  });

  it.each([
    "/api/health",
    "/.netlify/functions/api/health",
    "/.netlify/functions/api/api/health",
  ])("responds to health at %s", async (route) => {
    const response = await invoke(route);
    expect(response.statusCode).toBe(200);
    expect(payload(response)).toMatchObject({
      status: "ok",
      legacyAnalysis: "quarantined",
    });
  });

  it("keeps encoded normalization and the evidence profile contract", async () => {
    const response = await invoke(
      "/.netlify/functions/api/evidence/%20folr1%20",
    );
    expect(response.statusCode).toBe(200);
    expect(payload(response)).toEqual(profile("FOLR1"));
  });

  it("returns missing evidence profiles without invented measurements", async () => {
    const response = await invoke(
      "/.netlify/functions/api/evidence/UNKNOWN_TEST_GENE",
    );
    expect(response.statusCode).toBe(404);
    expect(payload(response)).toEqual(profile("UNKNOWN_TEST_GENE"));
  });

  it("preserves quarantine before body parsing in the function", async () => {
    const response = await invoke(
      "/.netlify/functions/api/learning/predictions",
      "POST",
      "{invalid",
    );
    expect(response.statusCode).toBe(503);
    expect(payload(response)).toMatchObject({ status: "unavailable" });
  });

  it("returns JSON 404 for unknown rewritten APIs", async () => {
    const response = await invoke("/.netlify/functions/api/missing");
    expect(response.statusCode).toBe(404);
    expect(payload(response)).toMatchObject({ code: "API_NOT_FOUND" });
  });

  it("safely rejects malformed JSON in the function", async () => {
    const response = await invoke(
      "/.netlify/functions/api/contact",
      "POST",
      "{invalid",
    );
    expect(response.statusCode).toBe(400);
    expect(payload(response)).toEqual({
      error: "Malformed request",
      code: "BAD_REQUEST",
    });
  });

  it("applies the body size limit to synthetic function streams", async () => {
    const response = await invoke(
      "/.netlify/functions/api/contact",
      "POST",
      JSON.stringify({ comments: "x".repeat(40_000) }),
    );
    expect(response.statusCode).toBe(413);
    expect(payload(response)).toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
  });

  it("parses valid contact JSON and truthfully reports unconfigured delivery", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("RESEND_FROM", "");
    try {
      const response = await invoke(
        "/.netlify/functions/api/contact",
        "POST",
        JSON.stringify({
          userName: "Synthetic test",
          email: "test@example.invalid",
          comments: "Fixture only",
        }),
      );
      expect(response.statusCode).toBe(503);
      expect(payload(response)).toMatchObject({ code: "CONTACT_UNAVAILABLE" });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
