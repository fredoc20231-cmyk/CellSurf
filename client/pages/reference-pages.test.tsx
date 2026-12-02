import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { evidenceCatalog, profile } from "../../shared/evidence";
import ReferenceDatabase from "./ReferenceDatabase";
import ReferenceDetail from "./ReferenceDetail";
import ReferenceCompare from "./ReferenceCompare";
import ReferenceMethods from "./ReferenceMethods";
import ReferenceHelp from "./ReferenceHelp";

const reportError = console.error;
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation((message, ...args) => {
    // These tests inspect static markup of a client-only SPA, not SSR hydration.
    if (
      typeof message === "string" &&
      message.startsWith("Warning: useLayoutEffect does nothing on the server")
    )
      return;
    reportError(message, ...args);
  });
});
afterEach(() => {
  state.error = null;
  state.pending = false;
  vi.restoreAllMocks();
});

const state = vi.hoisted(() => ({
  error: null as Error | null,
  pending: false,
}));
vi.mock("@/lib/reference", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/reference")>();
  const evidence = await import("../../shared/evidence");
  return {
    ...actual,
    useReferenceCatalog: () => ({
      data: evidence.evidenceCatalog(),
      isPending: state.pending,
      error: state.error,
      refetch: vi.fn(),
    }),
    useReferenceRecord: (gene: string) => ({
      data: evidence.profile(gene),
      isPending: state.pending,
      error: state.error,
      refetch: vi.fn(),
    }),
  };
});

function render(page: JSX.Element, url = "/database", route = "*") {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path={route} element={page} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("supported reference pages", () => {
  it("renders actual counts, navigation and no fabricated live-data status", () => {
    const html = render(<ReferenceDatabase />);
    expect(html).toContain(`${evidenceCatalog().length} bundled genes`);
    expect(html).toContain("Surface evidence unavailable");
    const requestedFigures = html.match(
      /<section[^>]*aria-labelledby="requested-figures-heading"[^>]*>([\s\S]*?)<\/section>/,
    )?.[1];
    expect(requestedFigures).toContain("Requested figures — unverified");
    expect(requestedFigures).toContain("not loaded catalog counts");
    expect(requestedFigures).toContain("10,245");
    expect(requestedFigures).toContain("3,182");
    const loadedMetrics = html.match(
      /<section[^>]*aria-labelledby="loaded-catalog-metrics"[^>]*>([\s\S]*?)<\/section>/,
    )?.[1];
    expect(loadedMetrics).toContain(`>${evidenceCatalog().length}</dd>`);
    expect(loadedMetrics).not.toContain("10,245");
    expect(loadedMetrics).not.toContain("3,182");
    expect(html).not.toContain("Live Data");
    expect(html).not.toContain("Sign In");
    expect(html).toContain('href="/docs"');
  });
  it("restores a query and filtering from the URL", () => {
    const html = render(<ReferenceDatabase />, "/database?q=folr1&tau=0.9");
    expect(html).toContain('href="/targets/FOLR1"');
    expect(html).not.toContain('href="/targets/EPCAM"');
    expect(html).toContain("Export all 1 results");
  });
  it("shows empty results distinctly from API failures", () => {
    expect(render(<ReferenceDatabase />, "/database?q=UNKNOWN")).toContain(
      "No records match",
    );
    state.error = new Error("API unavailable");
    const html = render(<ReferenceDatabase />);
    expect(html).toContain("could not be loaded");
    expect(html).not.toContain("No records match");
    state.error = null;
  });
  it("reports unsupported URL category filters", () =>
    expect(render(<ReferenceDatabase />, "/database?tissue=UNKNOWN")).toContain(
      "requested category is not available",
    ));
  it("renders the requested record, measured units and gaps", () => {
    const html = render(
      <ReferenceDetail />,
      "/targets/FOLR1",
      "/targets/:geneId",
    );
    expect(html).toContain(profile("FOLR1").source);
    expect(html).toContain("Median TPM");
    expect(html).toContain("Not measured in this release");
    expect(html.toLowerCase()).toContain("external searches");
  });
  it("rejects empty normalized gene identifiers without a perpetual spinner", () => {
    state.pending = true;
    const html = render(
      <ReferenceDetail />,
      "/targets/%20",
      "/targets/:geneId",
    );
    state.pending = false;
    expect(html).toContain("Invalid gene identifier");
    expect(html).not.toContain("Loading bundled reference records");
  });
  it("compares only selected genes and describes missing surface evidence", () => {
    const html = render(<ReferenceCompare />, "/compare?genes=FOLR1,EPCAM");
    expect(html).toContain('href="/targets/FOLR1"');
    expect(html).toContain('href="/targets/EPCAM"');
    expect(html).toContain("Not established");
    expect(html).toContain("no cross-assay normalization");
  });
  it("does not silently truncate an oversized comparison", () => {
    const genes = evidenceCatalog()
      .slice(0, 7)
      .map((record) => record.gene)
      .join(",");
    const html = render(<ReferenceCompare />, `/compare?genes=${genes}`);
    expect(html).toContain("more than six records");
    expect(html).not.toContain("Descriptive comparison");
  });
  it("explains unsupported features and local-only privacy in methods/help", () => {
    expect(render(<ReferenceMethods />, "/docs")).toContain(
      "not a server-side database search service",
    );
    const help = render(<ReferenceHelp />, "/help");
    expect(help).toContain("browser memory");
    expect(help).toContain("not supported");
  });
});
