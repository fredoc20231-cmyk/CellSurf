import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { evidenceCatalog } from "../../shared/evidence";
import { getPlatformMetrics } from "@/lib/platformMetrics";
import { referenceSchema } from "@/lib/reference";
import ReferenceHome from "./ReferenceHome";

const state = vi.hoisted(() => ({
  pending: false,
  error: null as Error | null,
  empty: false,
  noData: false,
}));
vi.mock("@/lib/reference", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/reference")>();
  const evidence = await import("../../shared/evidence");
  return {
    ...actual,
    useReferenceCatalog: () => ({
      data: state.noData
        ? undefined
        : state.empty
          ? []
          : evidence.evidenceCatalog(),
      isPending: state.pending,
      error: state.error,
      refetch: vi.fn(),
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
  state.empty = false;
  state.noData = false;
  vi.restoreAllMocks();
});
const render = () =>
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/"]}>
        <ReferenceHome />
      </MemoryRouter>
    </QueryClientProvider>,
  );
const main = (html: string) =>
  html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? "";

describe("real reference home dashboard", () => {
  it("shows actual gene, category and measured-slot coverage from the API catalog", () => {
    const metrics = getPlatformMetrics(
      evidenceCatalog().map((record) => referenceSchema.parse(record)),
    );
    const html = main(render());
    expect(html).toContain("Loaded reference coverage");
    expect(html).toContain(`>${metrics.geneCount}</dd>`);
    expect(html).toContain(`>${metrics.categoryCount}</dd>`);
    expect(html).toContain(
      `>${metrics.observedValueCount.toLocaleString("en-US")} / ${metrics.valueSlotCount.toLocaleString("en-US")}</dd>`,
    );
    expect(html).toContain(
      `${metrics.missingValueCount} missing listed gene-category values`,
    );
    expect(html).toContain("A measured zero counts as observed");
    expect(html).not.toContain("10,245");
    expect(html).not.toContain("3,182");
    expect(html).not.toContain("validated surface-protein atlas");
  });

  it("connects labeled gene search, data-bound example queries and all research resources", () => {
    const html = main(render());
    expect(html).toContain('role="search" aria-label="Home gene search"');
    expect(html).toContain('for="home-gene-query"');
    expect(html).toContain('aria-describedby="home-search-help"');
    for (const gene of ["FOLR1", "EPCAM", "ERBB2"]) {
      expect(evidenceCatalog().some((record) => record.gene === gene)).toBe(
        true,
      );
      expect(html).toContain(`href="/database?q=${gene}"`);
    }
    for (const route of [
      "/database",
      "/analysis",
      "/visualizations",
      "/surface-explorer",
      "/release",
      "/docs",
      "/help",
      "/compare",
    ]) {
      expect(html).toContain(`href="${route}"`);
    }
    expect(html).toContain("no tumor".replace("no", "No"));
    expect(html).toContain("not established by this reference");
  });

  it("provides a scoped, keyboard-scrollable category table with working real filter links", () => {
    const metrics = getPlatformMetrics(
      evidenceCatalog().map((record) => referenceSchema.parse(record)),
    );
    const html = main(render());
    expect(html).toContain(
      'role="region" aria-label="Category coverage table"',
    );
    expect(html).toContain('tabindex="0"');
    expect(html).toContain("<caption>");
    expect(html.match(/scope="col"/g)).toHaveLength(3);
    expect(html.match(/scope="row"/g)).toHaveLength(8);
    expect(html).toContain(
      `first 8 of ${metrics.categoryCount} categories alphabetically`,
    );
    for (const category of metrics.categoryCoverage.slice(0, 8)) {
      expect(html).toContain(
        `href="/database?tissue=${encodeURIComponent(category.category)}"`,
      );
    }
    expect(html).toContain("not patients");
  });

  it.each(["pending", "error", "noData"])(
    "does not fabricate dashboard coverage while %s",
    (mode) => {
      if (mode === "pending") state.pending = true;
      if (mode === "error") state.error = new Error("API unavailable");
      if (mode === "noData") state.noData = true;
      const html = main(render());
      expect(html.match(/<dd>Unavailable<\/dd>/g)).toHaveLength(3);
      expect(html).not.toContain("<dd>0</dd>");
      expect(html).not.toContain("<table");
      expect(html).not.toContain('href="/database?q=FOLR1"');
      expect(html).toContain("Category coverage unavailable");
      if (mode === "pending")
        expect(html).toContain("Loading bundled reference records");
      if (mode === "error")
        expect(html).toContain("Reference data could not be loaded");
    },
  );

  it("distinguishes a successfully loaded empty catalog from an unavailable API", () => {
    state.empty = true;
    const html = main(render());
    expect(html).toContain("<dd>0</dd>");
    expect(html).toContain("No bundled categories in the loaded catalog");
    expect(html).not.toContain("<dd>Unavailable</dd>");
    expect(html).not.toContain('href="/database?q=FOLR1"');
  });
});
