import { once } from "node:events";
import { createHash } from "node:crypto";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import bundledSnapshot from "../client/data/gtex-v8-curated.json";
import { canonicalJson } from "../shared/reference-integrity";
import { evidenceCatalog, profile } from "../shared/evidence";
import { referenceReleaseSchema } from "../shared/reference-release";
import { createReferenceRelease, referenceRelease } from "./reference-release";
import { createServer } from "./index";
import { createProductionServer } from "./production";
import { handler } from "../netlify/functions/api";

let server: Server;
let production: Server;
let base: string;
let productionBase: string;
beforeAll(async () => {
  server = createServer().listen(0, "127.0.0.1");
  production = createProductionServer(
    "/tmp/cellsurf-no-static-assets-required",
  ).listen(0, "127.0.0.1");
  await Promise.all([once(server, "listening"), once(production, "listening")]);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  productionBase = `http://127.0.0.1:${(production.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await Promise.all(
    [server, production].map(
      (listener) =>
        new Promise<void>((resolve, reject) => {
          listener.close((error) => (error ? reject(error) : resolve()));
          listener.closeAllConnections();
        }),
    ),
  );
});

describe("reference release manifest", () => {
  it("uses the exact shared contract with actual bundle counts, source declaration and canonical digest", () => {
    expect(referenceReleaseSchema.parse(referenceRelease)).toEqual(
      referenceRelease,
    );
    expect(Object.keys(referenceRelease)).toEqual([
      "schemaVersion",
      "releaseId",
      "source",
      "integrity",
      "coverage",
      "evidence",
      "checks",
      "scientificRelease",
      "limitations",
    ]);
    expect(referenceRelease.source).toEqual({
      declaredName: bundledSnapshot.source,
      upstreamVersion: "GTEx v8",
      upstreamAuthenticated: false,
      retrievalDate: null,
      licenseStatus: "unverified",
    });
    const digest = createHash("sha256")
      .update(canonicalJson(bundledSnapshot), "utf8")
      .digest("hex");
    expect(referenceRelease.integrity).toEqual({
      algorithm: "SHA-256",
      scope: "canonical-bundled-snapshot",
      digest,
      status: "passed",
    });
    expect(referenceRelease.releaseId).toBe(
      `cellsurf-gtex-v8-sha256-${digest}`,
    );
    expect(referenceRelease.coverage).toEqual({
      geneCount: 41,
      categoryCount: 54,
      culturedCategoryCount: 2,
      observedValueCount: 2214,
      missingValueCount: 0,
    });
  });

  it("fingerprints the complete original snapshot, including upstream metadata, not generated profiles", () => {
    const value = {
      source: "Synthetic fixture",
      tissues: ["Liver", "Lung"],
      genes: { TEST: { Liver: 0, Lung: null } },
      tau: { TEST: 0.8 },
      metadata: { b: 2, a: 1 },
    };
    const canonical =
      '{"genes":{"TEST":{"Liver":0,"Lung":null}},"metadata":{"a":1,"b":2},"source":"Synthetic fixture","tau":{"TEST":0.8},"tissues":["Liver","Lung"]}';
    const release = createReferenceRelease(value);
    expect(release.integrity.digest).toBe(
      createHash("sha256").update(canonical, "utf8").digest("hex"),
    );
    expect(release.coverage).toMatchObject({
      observedValueCount: 1,
      missingValueCount: 1,
    });
    expect(
      release.checks.find((check) => check.id === "measurement-coverage")
        ?.status,
    ).toBe("warning");
    expect(
      createReferenceRelease({ ...value, tau: { TEST: 0.9 } }).releaseId,
    ).not.toBe(release.releaseId);
    expect(
      createReferenceRelease({ ...value, metadata: { a: 1, b: 3 } }).releaseId,
    ).not.toBe(release.releaseId);
    expect(
      createReferenceRelease({ ...value, source: "Changed declaration" })
        .releaseId,
    ).not.toBe(release.releaseId);
    expect(
      createReferenceRelease({ ...value, tissues: ["Lung", "Liver"] })
        .releaseId,
    ).not.toBe(release.releaseId);
    expect(
      createReferenceRelease({
        metadata: { a: 1, b: 2 },
        tau: value.tau,
        genes: value.genes,
        tissues: value.tissues,
        source: value.source,
      }).releaseId,
    ).toBe(release.releaseId);
    const formattedAgain = JSON.parse(JSON.stringify(value, null, 4));
    expect(createReferenceRelease(formattedAgain).releaseId).toBe(
      release.releaseId,
    );
    expect(
      createHash("sha256")
        .update(JSON.stringify(value, null, 4))
        .digest("hex"),
    ).not.toBe(release.integrity.digest);
    expect(referenceRelease.integrity.digest).not.toBe(
      createHash("sha256")
        .update(canonicalJson(evidenceCatalog()))
        .digest("hex"),
    );
  });

  it("fails closed before claiming passed integrity for malformed snapshots", () => {
    expect(() =>
      createReferenceRelease({
        source: "fixture",
        tissues: ["Liver"],
        genes: { TEST: { Liver: NaN } },
      }),
    ).toThrow();
    expect(() =>
      createReferenceRelease({
        source: "fixture",
        tissues: ["Liver"],
        genes: { TEST: { Unexpected: null } },
      }),
    ).toThrow();
  });

  it("separates passed integrity from warnings about unauthenticated source, retrieval, license and evidence", () => {
    const checks = new Map(
      referenceRelease.checks.map((check) => [check.id, check]),
    );
    for (const id of [
      "structural-integrity",
      "numeric-integrity",
      "content-fingerprint",
    ])
      expect(checks.get(id)?.status).toBe("passed");
    for (const id of [
      "upstream-authentication",
      "retrieval-provenance",
      "license-provenance",
      "evidence-boundaries",
    ])
      expect(checks.get(id)?.status).toBe("warning");
    expect(checks.get("content-fingerprint")?.detail).toContain(
      "not a raw-file-byte hash",
    );
    expect(checks.get("content-fingerprint")?.detail).toContain(
      "source authentication",
    );
    expect(referenceRelease.evidence).toEqual({
      rna: "bundled_reference",
      surfaceLocalization: "not_measured",
      extracellularAccessibility: "not_measured",
      antibodyValidation: "not_measured",
      clinicalSuitability: "not_established",
    });
    expect(referenceRelease.scientificRelease.ready).toBe(false);
    expect(referenceRelease.scientificRelease.blockers.length).toBeGreaterThan(
      0,
    );
    expect(referenceRelease.limitations.length).toBeGreaterThan(0);
  });

  it.each([
    "geneCount",
    "categoryCount",
    "culturedCategoryCount",
    "observedValueCount",
    "missingValueCount",
  ] as const)("enforces finite nonnegative integer %s", (key) => {
    for (const value of [-1, 1.5, NaN, Infinity, "1"]) {
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          coverage: { ...referenceRelease.coverage, [key]: value },
        }).success,
      ).toBe(false);
    }
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        coverage: { ...referenceRelease.coverage, [key]: 0 },
      }).success,
    ).toBe(key === "culturedCategoryCount" || key === "missingValueCount");
  });

  it("rejects wrong digest, scope, source authentication, scientific readiness and extra manifest fields", () => {
    for (const digest of ["a".repeat(63), "A".repeat(64), "g".repeat(64)]) {
      expect(
        referenceReleaseSchema.safeParse({
          ...referenceRelease,
          integrity: { ...referenceRelease.integrity, digest },
        }).success,
      ).toBe(false);
    }
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        integrity: { ...referenceRelease.integrity, scope: "raw-file" },
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        source: { ...referenceRelease.source, upstreamAuthenticated: true },
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        scientificRelease: {
          ...referenceRelease.scientificRelease,
          ready: true,
        },
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        evidence: {
          ...referenceRelease.evidence,
          surfaceLocalization: "validated",
        },
      }).success,
    ).toBe(false);
    expect(
      referenceReleaseSchema.safeParse({
        ...referenceRelease,
        unexpected: "fixture",
      }).success,
    ).toBe(false);
  });
});

describe("release HTTP integration", () => {
  it("returns the validated release before fallback with safe JSON headers", async () => {
    const response = await fetch(`${base}/api/reference-release`, {
      headers: { Accept: "text/html" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(referenceReleaseSchema.parse(await response.json())).toEqual(
      referenceRelease,
    );
  });

  it.each([
    "/api/evidence",
    "/api/evidence/FOLR1",
    "/api/evidence/%20folr1%20",
    "/api/evidence/UNKNOWN_TEST_GENE",
  ])(
    "labels existing full bodies at %s with the matching release identity",
    async (route) => {
      const response = await fetch(base + route);
      expect(response.headers.get("x-cellsurf-reference-release")).toBe(
        referenceRelease.releaseId,
      );
      expect(response.status).toBe(
        route.endsWith("UNKNOWN_TEST_GENE") ? 404 : 200,
      );
      expect(await response.json()).toEqual(
        route === "/api/evidence"
          ? evidenceCatalog()
          : profile(
              route.endsWith("UNKNOWN_TEST_GENE")
                ? "UNKNOWN_TEST_GENE"
                : "FOLR1",
            ),
      );
    },
  );

  it("does not change health or unknown API bodies or accept unsupported release methods", async () => {
    const health = await fetch(`${base}/api/health`);
    expect(await health.json()).toEqual({
      status: "ok",
      service: "cellsurf-evidence",
      evidence: "bundled_reference",
      legacyAnalysis: "quarantined",
    });
    for (const [route, method] of [
      ["/api/reference-release/extra", "GET"],
      ["/api/reference-release", "DELETE"],
    ]) {
      const response = await fetch(base + route, { method });
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: "API endpoint not found",
        code: "API_NOT_FOUND",
      });
    }
  });

  it("serves the same manifest and profile identity through the production app without reading source files", async () => {
    const response = await fetch(`${productionBase}/api/reference-release`, {
      headers: { Accept: "text/html" },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(referenceRelease);
    const evidence = await fetch(`${productionBase}/api/evidence/FOLR1`);
    expect(evidence.headers.get("x-cellsurf-reference-release")).toBe(
      referenceRelease.releaseId,
    );
    expect(await evidence.json()).toEqual(profile("FOLR1"));
  });

  it.each([
    "/api/reference-release",
    "/.netlify/functions/api/reference-release",
    "/.netlify/functions/api/api/reference-release",
    "/.netlify/functions/api/evidence",
    "/.netlify/functions/api/evidence/FOLR1",
  ])(
    "serves the same release contract and headers through the Netlify adapter at %s",
    async (route) => {
      const response = (await handler(
        {
          path: route,
          httpMethod: "GET",
          body: null,
          headers: {},
          isBase64Encoded: false,
          requestContext: { identity: { sourceIp: "127.0.0.1" } },
          queryStringParameters: null,
        },
        {},
      )) as {
        statusCode: number;
        body: string;
        headers: Record<string, string>;
        isBase64Encoded: boolean;
      };
      const body = JSON.parse(
        response.isBase64Encoded
          ? Buffer.from(response.body, "base64").toString("utf8")
          : response.body,
      );
      expect(response.statusCode).toBe(200);
      if (route.endsWith("reference-release")) {
        expect(referenceReleaseSchema.parse(body)).toEqual(referenceRelease);
      } else {
        expect(response.headers["x-cellsurf-reference-release"]).toBe(
          referenceRelease.releaseId,
        );
        expect(body).toEqual(
          route.endsWith("FOLR1") ? profile("FOLR1") : evidenceCatalog(),
        );
      }
    },
  );
});
