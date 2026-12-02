import { afterEach, describe, expect, it, vi } from "vitest";
import { profile } from "../../shared/evidence";
import { referenceRelease } from "../../server/reference-release";
import { referenceSchema } from "./reference";
import { fetchConsistentReportRecords, fetchReferenceRelease } from "./release";
afterEach(() => vi.unstubAllGlobals());
const records = () => [referenceSchema.parse(profile("FOLR1"))];

describe("release-aware exports", () => {
  it("validates the manifest returned by the supported API", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(referenceRelease), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetch);
    expect(await fetchReferenceRelease()).toEqual(referenceRelease);
    expect(fetch).toHaveBeenCalledWith("/api/reference-release", {
      signal: undefined,
    });
  });
  it("does not silently substitute a release when the API fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("{}", { status: 503 })),
    );
    await expect(fetchReferenceRelease()).rejects.toThrow(/unavailable/);
  });
  it("rejects a source-authenticated claim not supported by this release schema", async () => {
    const forged = structuredClone(referenceRelease);
    (
      forged.source as { upstreamAuthenticated: boolean }
    ).upstreamAuthenticated = true;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(forged))),
    );
    await expect(fetchReferenceRelease()).rejects.toThrow();
  });
  it("requires the evidence release header to match the manifest", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify(records()), {
            headers: { "X-CellSurf-Reference-Release": "another-release" },
          }),
        ),
    );
    await expect(
      fetchConsistentReportRecords(records(), referenceRelease.releaseId),
    ).rejects.toThrow(/release changed/);
  });
  it("rejects missing headers instead of guessing the release", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify(records()))),
    );
    await expect(
      fetchConsistentReportRecords(records(), referenceRelease.releaseId),
    ).rejects.toThrow(/release changed/);
  });
  it("returns complete matching records and propagates abort signals", async () => {
    const abort = new AbortController();
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(records()), {
          headers: {
            "X-CellSurf-Reference-Release": referenceRelease.releaseId,
          },
        }),
      );
    vi.stubGlobal("fetch", fetch);
    expect(
      await fetchConsistentReportRecords(
        records(),
        referenceRelease.releaseId,
        abort.signal,
      ),
    ).toEqual(records());
    expect(fetch).toHaveBeenCalledWith("/api/evidence", {
      signal: abort.signal,
    });
  });
  it("rejects records that changed since the displayed view", async () => {
    const changed = records();
    changed[0].source += " changed";
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify(changed), {
            headers: {
              "X-CellSurf-Reference-Release": referenceRelease.releaseId,
            },
          }),
        ),
    );
    await expect(
      fetchConsistentReportRecords(records(), referenceRelease.releaseId),
    ).rejects.toThrow(/changed since/);
  });
});
