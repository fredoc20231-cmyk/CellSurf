import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { referenceRelease } from "../../server/reference-release";
import ReferenceRelease from "./ReferenceRelease";
const state = vi.hoisted(() => ({
  pending: false,
  error: null as Error | null,
}));
vi.mock("@/lib/release", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/release")>();
  const release = await import("../../server/reference-release");
  return {
    ...actual,
    useReferenceRelease: () => ({
      data: state.pending ? undefined : release.referenceRelease,
      isPending: state.pending,
      error: state.error,
      refetch: vi.fn(),
    }),
  };
});
vi.mock("@/lib/reference", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/reference")>();
  const data = await import("../../shared/evidence");
  return {
    ...actual,
    useReferenceCatalog: () => ({
      data: data.evidenceCatalog(),
      isPending: false,
      error: null,
      refetch: vi.fn(),
    }),
  };
});
const originalError = console.error;
beforeEach(() =>
  vi.spyOn(console, "error").mockImplementation((message, ...args) => {
    if (
      typeof message === "string" &&
      message.startsWith("Warning: useLayoutEffect does nothing on the server")
    )
      return;
    originalError(message, ...args);
  }),
);
afterEach(() => {
  state.pending = false;
  state.error = null;
  vi.restoreAllMocks();
});
const render = () =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={["/release"]}>
      <ReferenceRelease />
    </MemoryRouter>,
  );

describe("reference release resource", () => {
  it("shows the real release fingerprint and observed-value coverage", () => {
    const html = render();
    expect(html).toContain(referenceRelease.integrity.digest);
    expect(html).toContain(referenceRelease.releaseId);
    expect(html).toContain(
      `${referenceRelease.coverage.observedValueCount} observed values`,
    );
    expect(html).toContain(
      `${referenceRelease.coverage.geneCount} bundled genes`,
    );
    expect(html).toContain("Download complete release report");
  });
  it("separates structural checks from source authentication and scientific readiness", () => {
    const html = render();
    expect(html).toContain("Integrity is not authenticity");
    expect(html).toContain("Pending independent verification");
    expect(html).toContain("Not ready for a validated scientific release");
    expect(html).toContain("Not a raw upstream-file digest");
    expect(html).not.toContain("Source verified");
  });
  it("keeps local verification available during API errors", () => {
    state.error = new Error("Reference release unavailable (503)");
    const html = render();
    expect(html).toContain("Reference data could not be loaded");
    expect(html).toContain("Check a report locally");
    expect(html).not.toContain("Download complete release report");
  });
  it("states the upload boundary, file bound and checksum limitations", () => {
    const html = render();
    expect(html).toContain("maximum 5 MB");
    expect(html).toContain("not uploaded or retained");
    expect(html).toContain("does not establish authorship");
    expect(html).toContain('type="file"');
  });
  it("has a distinct loading state rather than invented release counts", () => {
    state.pending = true;
    const html = render();
    expect(html).toContain("Loading bundled reference records");
    expect(html).not.toContain(referenceRelease.integrity.digest);
  });
});
