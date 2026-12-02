import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Evidence from "./Evidence";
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
afterEach(() => vi.restoreAllMocks());
const render = (title?: string) =>
  renderToStaticMarkup(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={[title ? "/analysis" : "/evidence"]}>
        <Evidence title={title} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
describe("direct supported analysis workspace", () => {
  it("renders Analysis with the actual reference and local cohort controls", () => {
    const html = render("Analysis");
    expect(html).toMatch(/<h1[^>]*>Analysis<\/h1>/);
    expect(html).toContain('id="reference"');
    expect(html).toContain('id="reference-gene"');
    expect(html).toContain('id="cohort-analysis"');
    expect(html).toContain('type="file"');
    expect(html).toContain("Pareto comparison");
    expect(html).toContain("Joint detection");
    expect(html).toContain("RNA is not surface-protein evidence");
  });
  it("keeps the existing evidence resource title and methods links", () => {
    const html = render();
    expect(html).toMatch(/<h1[^>]*>Evidence workspace<\/h1>/);
    expect(html).toContain('href="/docs"');
    expect(html).toContain("Reference matrix CSV");
  });
});
