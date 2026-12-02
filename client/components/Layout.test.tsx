import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { evidenceCatalog } from "../../shared/evidence";
import { Layout, activePrimaryPath } from "./Layout";

const state = vi.hoisted(() => ({
  pending: false,
  error: null as Error | null,
  noData: false,
}));
vi.mock("@/lib/reference", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/reference")>();
  const evidence = await import("../../shared/evidence");
  return {
    ...actual,
    useReferenceCatalog: () => ({
      data: state.noData ? undefined : evidence.evidenceCatalog(),
      isPending: state.pending,
      error: state.error,
    }),
  };
});
const originalError = console.error;
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation((message, ...args) => {
    if (
      typeof message === "string" &&
      message.startsWith("Warning: useLayoutEffect does nothing on the server")
    )
      return;
    originalError(message, ...args);
  });
});
afterEach(() => {
  state.pending = false;
  state.error = null;
  state.noData = false;
  vi.restoreAllMocks();
});

const render = (url = "/", route = "*") =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route
            path={route}
            element={
              <Layout>
                <h1>Test workspace</h1>
              </Layout>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
const primary = (html: string) =>
  html.match(/<nav[^>]*aria-label="Primary"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
const metrics = (html: string) =>
  html.match(
    /<section[^>]*aria-labelledby="loaded-catalog-metrics"[^>]*>([\s\S]*?)<\/section>/,
  )?.[1] ?? "";

describe("scientific left-panel layout", () => {
  it("renders exactly seven primary links in requested label and path order", () => {
    const html = render();
    const nav = primary(html);
    const labels = Array.from(
      nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g),
    ).map((match) => [match[1], match[2].replace(/<[^>]*>/g, "")]);
    expect(labels).toEqual([
      ["/", "Home"],
      ["/database", "Database"],
      ["/analysis", "Analysis"],
      ["/visualizations", "Visualizations"],
      ["/surface-explorer", "Surface Explorer"],
      ["/docs", "Documentation"],
      ["/help", "Help"],
    ]);
    const resources = html.match(
      /<nav[^>]*aria-label="Research resources"[^>]*>([\s\S]*?)<\/nav>/,
    )?.[1];
    expect(resources).toContain('href="/compare"');
    expect(resources).toContain('href="/release"');
    expect(nav).not.toContain('href="/compare"');
    expect(nav).not.toContain('href="/release"');
  });

  it.each([
    ["/", "/"],
    ["/database", "/database"],
    ["/analysis", "/analysis"],
    ["/evidence", "/analysis"],
    ["/targets/FOLR1", "/database"],
    ["/visualizations", "/visualizations"],
    ["/surface-explorer", "/surface-explorer"],
    ["/docs", "/docs"],
    ["/help", "/help"],
  ])("marks %s as the %s primary section", (url, active) => {
    const nav = primary(render(url));
    const link = Array.from(nav.matchAll(/<a\b[^>]*>/g)).filter((match) =>
      match[0].includes('aria-current="page"'),
    );
    expect(link).toHaveLength(1);
    expect(link[0][0]).toContain(`href="${active}"`);
    expect(activePrimaryPath(url)).toBe(active);
  });

  it("does not falsely activate Home for secondary or unknown routes", () => {
    for (const url of ["/compare", "/release", "/unknown"]) {
      expect(primary(render(url))).not.toContain('aria-current="page"');
      expect(activePrimaryPath(url)).toBeUndefined();
    }
  });

  it("preserves skip navigation, landmarks, labeled search and mobile controls", () => {
    const html = render();
    expect(html).toContain('href="#main-content"');
    expect(html).toContain('<main id="main-content" tabindex="-1"');
    expect(html).toContain('role="search" aria-label="Site gene search"');
    expect(html).toContain('for="global-search"');
    expect(html).toContain(
      'aria-label="Open navigation" aria-expanded="false" aria-controls="workspace-navigation"',
    );
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('<span aria-current="page"');
    expect(html).toContain("<header");
    expect(html).toContain("<footer");
  });

  it("uses Database and the gene symbol in record breadcrumbs, and Analysis for legacy evidence", () => {
    const record = render("/targets/FOLR1", "/targets/:geneId");
    const breadcrumb = record.match(
      /<nav[^>]*aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/,
    )?.[1];
    expect(breadcrumb).toContain('href="/database"');
    expect(breadcrumb).toContain("Database");
    expect(breadcrumb).toContain("FOLR1");
    expect(render("/evidence")).toContain(
      'class="font-semibold text-foreground">Analysis</span>',
    );
  });

  it("separates real bundled counts and unknown druggability from requested unverified figures", () => {
    const html = render();
    const loaded = metrics(html);
    expect(loaded).toContain(`>${evidenceCatalog().length}</dd>`);
    expect(loaded).toContain("Available bundled gene records");
    expect(loaded).toContain("Not evaluated");
    expect(loaded).toContain("No supported druggability source");
    expect(loaded).not.toContain("10,245");
    expect(loaded).not.toContain("3,182");
    const requested = html.match(
      /<section[^>]*aria-labelledby="requested-figures-heading"[^>]*>([\s\S]*?)<\/section>/,
    )?.[1];
    expect(requested).toContain("Requested figures — unverified");
    expect(requested).toContain("not loaded catalog counts");
    expect(requested).toContain("10,245");
    expect(requested).toContain("3,182");
    expect(html).not.toContain("Live Data");
    expect(html).not.toContain("Sign In");
  });

  it.each(["pending", "error", "noData"])(
    "shows unavailable rather than a zero or stale count on %s",
    (mode) => {
      if (mode === "pending") state.pending = true;
      if (mode === "error") state.error = new Error("API unavailable");
      if (mode === "noData") state.noData = true;
      const loaded = metrics(render());
      expect(loaded).toContain("Unavailable");
      expect(loaded).not.toContain(`>${evidenceCatalog().length}</dd>`);
      expect(loaded).not.toContain(">0</dd>");
      expect(loaded).toContain("Not evaluated");
    },
  );
});
