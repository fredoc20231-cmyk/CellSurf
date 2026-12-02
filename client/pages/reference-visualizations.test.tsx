import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  evidenceCatalog as bundledCatalog,
  profile as bundledProfile,
  summarize,
} from "../../shared/evidence";
import { referenceSchema } from "@/lib/reference";
import type { ReferenceRecord } from "@/lib/reference";
import {
  exactTpm,
  heatmapColor,
  mappedFraction,
  visualizationDomain,
  visualizationRows,
} from "@/lib/visualizations";
import ReferenceVisualizations from "./ReferenceVisualizations";

const profile = (gene: string) => referenceSchema.parse(bundledProfile(gene));
const evidenceCatalog = () =>
  bundledCatalog().map((record) => referenceSchema.parse(record));

const state = vi.hoisted(() => ({
  data: [] as ReferenceRecord[],
  pending: false,
  error: null as Error | null,
  refetch: vi.fn(),
  exportReference: vi.fn(),
  buttons: [] as {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }[],
  reports: [] as { records: ReferenceRecord[]; scope: string }[],
}));

vi.mock("@/lib/reference", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/reference")>()),
  useReferenceCatalog: () => ({
    data: state.data,
    isPending: state.pending,
    error: state.error,
    refetch: state.refetch,
  }),
  exportReference: state.exportReference,
}));
vi.mock("@/components/ResearchReportButton", () => ({
  ResearchReportButton: (props: {
    records: ReferenceRecord[];
    scope: string;
    label: string;
  }) => {
    state.reports.push(props);
    return (
      <button
        type="button"
        disabled={!props.records.length}
        data-report-scope={props.scope}
      >
        {props.label}
      </button>
    );
  },
}));
vi.mock("@/components/ui/button", () => ({
  Button: (props: {
    children: ReactNode;
    disabled?: boolean;
    onClick?: () => void;
  }) => {
    state.buttons.push(props);
    return (
      <button disabled={props.disabled} onClick={props.onClick}>
        {props.children}
      </button>
    );
  },
}));

const originalError = console.error;
beforeEach(() => {
  state.data = evidenceCatalog();
  state.pending = false;
  state.error = null;
  state.buttons = [];
  state.reports = [];
  state.exportReference.mockClear();
  state.refetch.mockClear();
  vi.spyOn(console, "error").mockImplementation((message, ...args) => {
    if (
      typeof message === "string" &&
      message.startsWith("Warning: useLayoutEffect does nothing on the server")
    )
      return;
    originalError(message, ...args);
  });
});
afterEach(() => vi.restoreAllMocks());

function render(query = "") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={[`/visualizations${query ? `?${query}` : ""}`]}
      >
        <ReferenceVisualizations />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  client.clear();
  return html;
}
const report = () => state.reports[state.reports.length - 1];
const csvButton = () =>
  state.buttons.find((button) =>
    JSON.stringify(button.children).includes(
      "Export selected complete records",
    ),
  )!;

function missingRecord() {
  const record = profile("FOLR1");
  return {
    ...record,
    tissues: record.tissues.map((item) => ({ ...item, tpm: null })),
    all: summarize([]),
    normal: summarize([]),
    maximumCategory: null,
  };
}

describe("reference visualizations page", () => {
  it("renders a real catalog-derived profile default, scientific units, context and resource links", () => {
    const html = render();
    expect(html).toContain(">Visualizations</h1>");
    expect(html).toContain("FOLR1 · RNA expression profile");
    expect(html).toContain(profile("FOLR1").source);
    expect(html).toContain("category-level median bulk RNA");
    expect(html).toContain("Linear mapping");
    expect(html).toContain('href="/database"');
    expect(html).toContain('href="/docs"');
    expect(html).toContain('href="/targets/FOLR1"');
    expect(html).toContain("same-cell co-expression");
    expect(html).not.toContain("Live Data");
    expect(report().scope).toBe("selected");
    expect(report().records).toEqual([profile("FOLR1")]);
  });
  it("falls back to an actually available gene rather than a hard-coded unavailable FOLR1", () => {
    state.data = [profile("EPCAM")];
    expect(render()).toContain("EPCAM · RNA expression profile");
    expect(report().records).toEqual([profile("EPCAM")]);
  });
  it("restores heatmap, selection, cultured exclusion and log1p controls from the URL", () => {
    const html = render(
      "genes=folr1,EPCAM&view=heatmap&scale=log1p&cultured=exclude",
    );
    expect(html).toContain("RNA expression heatmap");
    expect(html).toContain("Log1p mapping: ln(1+TPM), the natural logarithm");
    expect(html).toContain('value="heatmap" selected=""');
    expect(html).toContain('value="log1p" selected=""');
    expect(html).toContain('checked=""');
    expect(html).toContain('href="/targets/EPCAM"');
    expect(html).not.toContain("FOLR1 · RNA expression profile");
    expect(report().scope).toBe("comparison");
    expect(report().records.map((record) => record.gene)).toEqual([
      "FOLR1",
      "EPCAM",
    ]);
  });
  it("renders every shown category in the exact table without rounding the source values", () => {
    const record = profile("FOLR1");
    const html = render("genes=FOLR1");
    expect(html).toContain("unrounded numeric values");
    for (const item of record.tissues) {
      expect(html).toContain(item.tissue.replace(/_/g, " "));
      expect(html).toContain(exactTpm(item.tpm));
    }
    expect(html).toContain(`${record.tissues.length} shown categories`);
  });
  it("maps bars using actual TPM ratios, not decorative lengths", () => {
    const record = profile("FOLR1");
    const html = render("genes=FOLR1&view=profile&scale=linear");
    const rows = visualizationRows([record], false);
    const domain = visualizationDomain(
      rows.flatMap((row) => row.values),
      "linear",
    );
    for (const item of record.tissues.filter((item) => item.tpm !== null)) {
      expect(html).toContain(
        `width:${mappedFraction(item.tpm, domain)! * 100}%`,
      );
    }
  });
  it("heatmap cells use one shared selected-record domain and display actual TPM", () => {
    const records = [profile("FOLR1"), profile("EPCAM")];
    const rows = visualizationRows(records, false);
    const domain = visualizationDomain(
      rows.flatMap((row) => row.values),
      "log1p",
    );
    const html = render("genes=FOLR1,EPCAM&view=heatmap&scale=log1p");
    for (const row of rows)
      for (const value of row.values) {
        expect(html).toContain(heatmapColor(mappedFraction(value, domain)));
        expect(html).toContain(exactTpm(value));
      }
    expect(html).toContain(
      `Shown maximum: <span class="font-mono">${exactTpm(domain.maxTpm)}</span>`,
    );
    expect(html).toContain("no row-wise or gene-wise normalization");
  });
  it("excludes cultured values from the view but passes complete records to CSV and JSON exports", () => {
    const html = render("genes=FOLR1,EPCAM&view=heatmap&cultured=exclude");
    expect(html).not.toContain("Cells EBV-transformed lymphocytes");
    expect(html).not.toContain("Cells Cultured fibroblasts");
    expect(html).toContain("retain all categories");
    const complete = [profile("FOLR1"), profile("EPCAM")];
    expect(report().records).toEqual(complete);
    expect(csvButton().disabled).toBe(false);
    csvButton().onClick!();
    expect(state.exportReference).toHaveBeenCalledWith(
      complete,
      "cellsurf-visualizations-complete-records.csv",
    );
    expect(
      complete.every((record) =>
        record.tissues.some((item) => item.tissue.startsWith("Cells_")),
      ),
    ).toBe(true);
  });
  it("rejects an unknown gene alongside a known gene instead of producing a partial plot or export", () => {
    const html = render("genes=FOLR1,UNKNOWN&view=heatmap");
    expect(html).toContain("Invalid visualization request");
    expect(html).toContain("Not in this bundled reference: UNKNOWN");
    expect(html).not.toContain("Exact measurements · table alternative");
    expect(html).not.toContain("No measured RNA values");
    expect(report().records).toEqual([]);
    expect(csvButton().disabled).toBe(true);
  });
  it("rejects seven selections without truncating their removal controls", () => {
    const genes = evidenceCatalog()
      .slice(0, 7)
      .map((record) => record.gene);
    const html = render(`genes=${genes.join(",")}&view=heatmap`);
    expect(html).toContain("more than six genes");
    genes.forEach((gene) =>
      expect(html).toContain(`Remove ${gene} from visualization`),
    );
    expect(html).not.toContain("RNA expression heatmap</h2>");
    expect(report().records).toEqual([]);
    expect(csvButton().disabled).toBe(true);
  });
  it("supports exactly six heatmap genes and comparison export scope", () => {
    const genes = evidenceCatalog()
      .slice(0, 6)
      .map((record) => record.gene);
    expect(render(`genes=${genes.join(",")}&view=heatmap`)).toContain(
      "RNA expression heatmap</h2>",
    );
    expect(report().scope).toBe("comparison");
    expect(report().records).toHaveLength(6);
  });
  it.each([
    "genes=FOLR1,EPCAM&view=profile",
    "genes=FOLR1&scale=log2",
    "genes=FOLR1&view=umap",
    "genes=FOLR1&cultured=maybe",
    "genes=%3Cscript%3E",
  ])(
    "blocks invalid controls without a substitute visualization: %s",
    (query) => {
      const html = render(query);
      expect(html).toContain("Invalid visualization request");
      expect(html).not.toContain("Exact measurements · table alternative");
      expect(report().records).toEqual([]);
      expect(csvButton().disabled).toBe(true);
    },
  );
  it("distinguishes API failure, pending state, actual empty catalog, and empty selection", () => {
    state.pending = true;
    expect(render()).toContain("Loading bundled reference records");
    expect(state.reports).toHaveLength(0);
    state.pending = false;
    state.error = new Error("Reference API unavailable (503)");
    let html = render("genes=UNKNOWN");
    expect(html).toContain("Reference data could not be loaded");
    expect(html).toContain("Reference API unavailable (503)");
    expect(html).not.toContain("Invalid visualization request");
    expect(html).not.toContain("No bundled RNA records available");
    const retry = state.buttons.find(
      (button) => button.children === "Retry request",
    )!;
    retry.onClick!();
    expect(state.refetch).toHaveBeenCalled();
    state.error = null;
    state.data = [];
    html = render();
    expect(html).toContain("No bundled RNA records available");
    expect(html).not.toContain("could not be loaded");
    state.data = evidenceCatalog();
    html = render("genes=");
    expect(html).toContain("Choose a gene to visualize");
    expect(html).not.toContain("No measured RNA values");
  });
  it("separates missing observations from observed zero in text and color", () => {
    const missing = missingRecord();
    const measured = profile("EPCAM");
    const tissues = measured.tissues.map((item) => ({ ...item, tpm: 0 }));
    state.data = [
      missing,
      {
        ...measured,
        tissues,
        all: summarize(tissues.map(() => 0)),
        normal: summarize(
          tissues
            .filter((item) => !item.tissue.startsWith("Cells_"))
            .map(() => 0),
        ),
        maximumCategory: tissues[0].tissue,
      },
    ];
    const html = render("genes=FOLR1,EPCAM&view=heatmap");
    expect(html).toContain("background-color:#e2e8f0");
    expect(html).toContain("background-color:rgb(240, 253, 250)");
    expect(html).toContain("Not measured");
    expect(html).toContain("observed zero");
    expect(html).toContain("All observed values are zero");
    expect(html).not.toContain("50% intensity");
    expect(html).not.toContain("100% intensity");
  });
  it("shows genuinely all-missing selected data without an API error or invented scale", () => {
    state.data = [missingRecord()];
    const html = render("genes=FOLR1&scale=log1p");
    expect(html).toContain("No measured RNA values in the shown categories");
    expect(html).toContain("No observed numeric domain");
    expect(html).not.toContain("could not be loaded");
    expect(html).not.toContain("Invalid visualization request");
    expect(html).not.toContain("100% intensity");
    expect(csvButton().disabled).toBe(false);
    expect(report().records).toEqual(state.data);
  });
  it("bounds wide matrices in keyboard-focusable scroll regions with semantic headers", () => {
    const html = render("genes=FOLR1,EPCAM&view=heatmap");
    expect(html).toContain(
      'aria-label="RNA expression heatmap; scroll horizontally and vertically"',
    );
    expect(html).toContain(
      'aria-label="Exact shown category measurements; scroll to inspect every value"',
    );
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain("max-h-[40rem]");
    expect(html).toContain("max-w-full overflow-auto");
    expect(html).toContain("min-width:500px");
  });
});
