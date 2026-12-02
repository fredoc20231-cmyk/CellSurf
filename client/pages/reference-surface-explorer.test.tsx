import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { evidenceCatalog, profile, summarize } from "../../shared/evidence";
import { filterCatalog } from "@/lib/catalog";
import { referenceSchema, type ReferenceRecord } from "@/lib/reference";
import type { ResearchReportScope } from "@/lib/researchReport";
import ReferenceSurfaceExplorer from "./ReferenceSurfaceExplorer";

const state = vi.hoisted(() => ({
  records: [] as ReferenceRecord[],
  pending: false,
  error: null as Error | null,
  exportCsv: vi.fn(),
  refetch: vi.fn(),
  buttons: [] as Array<{
    label: string;
    disabled?: boolean;
    onClick?: ButtonHTMLAttributes<HTMLButtonElement>["onClick"];
  }>,
  reports: [] as Array<{
    records: ReferenceRecord[];
    scope: ResearchReportScope;
    label: string;
  }>,
}));

vi.mock("@/lib/reference", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/reference")>()),
  useReferenceCatalog: () => ({
    data: state.records,
    isPending: state.pending,
    error: state.error,
    refetch: state.refetch,
  }),
  exportReference: state.exportCsv,
}));
// Retain the actual page/router and capture only external action boundaries.
vi.mock("@/components/Layout", () => ({
  Layout: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
vi.mock("@/components/ResearchReportButton", () => ({
  ResearchReportButton: (props: (typeof state.reports)[number]) => {
    state.reports.push(props);
    return <button disabled={!props.records.length}>{props.label}</button>;
  },
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    variant: _variant,
    size: _size,
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement> & {
    children?: ReactNode;
    variant?: string;
    size?: string;
  }) => {
    state.buttons.push({
      label: renderToStaticMarkup(<>{children}</>).replace(/<[^>]*>/g, ""),
      disabled: props.disabled,
      onClick: props.onClick,
    });
    return <button {...props}>{children}</button>;
  },
}));

const originalConsoleError = console.error;
beforeEach(() => {
  state.records = evidenceCatalog().map((record) =>
    referenceSchema.parse(record),
  );
  state.pending = false;
  state.error = null;
  state.buttons = [];
  state.reports = [];
  state.exportCsv.mockClear();
  state.refetch.mockClear();
  vi.spyOn(console, "error").mockImplementation((message, ...args) => {
    if (
      typeof message === "string" &&
      message.startsWith("Warning: useLayoutEffect does nothing on the server")
    )
      return;
    originalConsoleError(message, ...args);
  });
});
afterEach(() => vi.restoreAllMocks());

function render(query = "") {
  state.buttons = [];
  state.reports = [];
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/surface-explorer${query}`]}>
      <ReferenceSurfaceExplorer />
    </MemoryRouter>,
  );
}
function candidateTable(html: string) {
  return (
    html.match(
      /aria-label="RNA candidate results table"[\s\S]*?<\/table>/,
    )?.[0] ?? ""
  );
}
function candidateGenes(html: string) {
  return Array.from(
    candidateTable(html).matchAll(/href="\/targets\/([A-Z0-9_.-]+)"/g),
    (match) => match[1],
  );
}
function button(label: string) {
  const value = state.buttons.find((item) => item.label.includes(label));
  expect(value, `Missing button: ${label}`).toBeDefined();
  return value!;
}
function click(label: string) {
  const action = button(label);
  expect(action.disabled).not.toBe(true);
  action.onClick?.({} as Parameters<NonNullable<typeof action.onClick>>[0]);
}
function fixtureRecord(gene: string, values: Array<number | null>) {
  const base = referenceSchema.parse(profile("FOLR1"));
  const categories = ["Lung", "Kidney_Cortex", "Cells_Cultured"];
  const tissues = categories.map((tissue, index) => ({
    tissue,
    tpm: values[index],
  }));
  const measured = tissues.filter((item) => item.tpm !== null);
  const all = summarize(measured.map((item) => item.tpm!));
  return referenceSchema.parse({
    ...base,
    gene,
    tissues,
    all,
    normal: summarize(
      measured
        .filter((item) => !item.tissue.startsWith("Cells_"))
        .map((item) => item.tpm!),
    ),
    maximumCategory:
      measured.find((item) => item.tpm === all.max)?.tissue ?? null,
    limitations:
      "Test-only RNA fixture; no surface, antibody or clinical evidence.",
  });
}

describe("RNA-backed Surface Explorer", () => {
  it("renders actual catalog counts, source, RNA metrics and accessible results", () => {
    const html = render();
    expect(html).toContain("Surface Explorer</h1>");
    expect(html).toContain(
      "RNA candidate exploration—not a validated surface atlas.",
    );
    expect(html).toContain(`${state.records.length} bundled gene records`);
    expect(html).toContain(state.records[0].source);
    expect(html).toContain("Maximum median TPM");
    expect(html).toContain("Specificity τ");
    expect(candidateTable(html)).toContain('tabindex="0"');
    expect(html).toContain('aria-label="Evidence availability table"');
    expect(candidateGenes(html)).toEqual(
      state.records.slice(0, 15).map((record) => record.gene),
    );
    expect(html).not.toContain("10,245");
    expect(html).not.toContain("3,182");
  });

  it("restores case-insensitive OR partial-symbol queries without adding alias semantics", () => {
    const html = render("?q=folr%3Bepcam");
    expect(candidateGenes(html)).toEqual(["EPCAM", "FOLR1"]);
    expect(html).toContain('value="folr;epcam"');
    expect(render("?q=CD326")).toContain("No RNA records match these filters");
  });

  it("restores category, numeric thresholds, cultured exclusion, sort and selected records", () => {
    const params = new URLSearchParams({
      q: "folr1 epcam mesothelin msln",
      tissue: "Lung",
      tpm: "1",
      tau: "0.1",
      cultured: "exclude",
      sort: "tau",
      selected: "epcam, FOLR1,epcam",
    });
    const html = render(`?${params}`);
    const expected = filterCatalog(state.records, {
      query: params.get("q")!,
      tissue: "Lung",
      minTpm: 1,
      minTau: 0.1,
      excludeCultured: true,
      sort: "tau",
    });
    expect(expected.length).toBeGreaterThan(0);
    expect(candidateGenes(html)).toEqual(expected.map((record) => record.gene));
    expect(html).toContain('value="Lung" selected=""');
    expect(html).toContain('value="tau" selected=""');
    expect(html).toContain("Minimum category TPM");
    expect(html).toContain("non-cultured RNA summaries");
    expect(html).toContain("Selected records: 2 / 6");
    expect(html).toContain(
      'href="/compare?genes=EPCAM%2CFOLR1&amp;cultured=exclude"',
    );
    expect(
      state.reports.find((report) => report.scope === "all_filtered")?.records,
    ).toEqual(expected);
    expect(
      state.reports
        .find((report) => report.scope === "selected")
        ?.records.map((record) => record.gene),
    ).toEqual(["EPCAM", "FOLR1"]);
  });

  it("uses category TPM for filtering but maximum TPM for maximum-TPM sorting", () => {
    state.records = [
      fixtureRecord("EPCAM", [10, 5, 100]),
      fixtureRecord("FOLR1", [20, 1, 30]),
    ];
    expect(candidateGenes(render("?tissue=Lung&tpm=5&sort=tpm"))).toEqual([
      "EPCAM",
      "FOLR1",
    ]);
    expect(
      candidateGenes(render("?tissue=Lung&tpm=5&sort=tpm&cultured=exclude")),
    ).toEqual(["FOLR1", "EPCAM"]);
    expect(candidateGenes(render("?tissue=Lung&tpm=15"))).toEqual(["FOLR1"]);
  });

  it("bounds finite URL thresholds and falls back safely for non-finite values", () => {
    const html = render("?tpm=Infinity&tau=NaN&page=Infinity&sort=unsupported");
    expect(candidateGenes(html)).toEqual(
      state.records.slice(0, 15).map((record) => record.gene),
    );
    expect(html).toContain("Page 1 of");
    expect(html).not.toContain('value="Infinity"');
    expect(html).not.toContain('value="NaN"');
    expect(candidateGenes(render("?tpm=-5&tau=-2"))).toEqual(
      state.records.slice(0, 15).map((record) => record.gene),
    );
    expect(render("?tpm=1000001&tau=1.1")).toContain(
      "No RNA records match these filters",
    );
  });

  it("restores page state while keeping all-filtered CSV/report exports complete", () => {
    const html = render("?page=2&selected=FOLR1,EPCAM&cultured=exclude");
    expect(html).toContain("Page 2 of");
    expect(candidateGenes(html)).toEqual(
      state.records.slice(15, 30).map((record) => record.gene),
    );
    click(`Export all ${state.records.length} filtered records`);
    expect(state.exportCsv).toHaveBeenCalledWith(
      state.records,
      "cellsurf-surface-explorer-all-filtered-records.csv",
    );
    const report = state.reports.find((item) => item.scope === "all_filtered")!;
    expect(report.records).toEqual(state.records);
    expect(
      report.records.every((record) =>
        record.tissues.some((item) => item.tissue.startsWith("Cells_")),
      ),
    ).toBe(true);
    expect(html).toContain("not only this page");
    expect(render("?page=999999")).toContain(
      `Page ${Math.ceil(state.records.length / 15)} of ${Math.ceil(state.records.length / 15)}`,
    );
  });

  it("exports all selected complete records even when outside the current filters", () => {
    render("?q=FOLR1&selected=EPCAM,MSLN&cultured=exclude");
    click("Export selected 2 records");
    const selected = ["EPCAM", "MSLN"].map((gene) =>
      state.records.find((record) => record.gene === gene)!,
    );
    expect(state.exportCsv).toHaveBeenCalledWith(
      selected,
      "cellsurf-surface-explorer-selected-records.csv",
    );
    expect(
      state.reports.find((report) => report.scope === "selected")?.records,
    ).toEqual(selected);
    expect(
      selected.every(
        (record) => record.tissues.length === state.records[0].tissues.length,
      ),
    ).toBe(true);
  });

  it("preserves an oversized URL selection, blocks comparison and exports all seven", () => {
    const genes = state.records.slice(0, 7).map((record) => record.gene);
    const html = render(`?selected=${genes.join(",")}`);
    expect(html).toContain("more than six records");
    expect(html).toContain("no selection has been silently truncated");
    expect(html).toContain("Selected records: 7 / 6");
    expect(html).not.toContain('href="/compare?genes=');
    expect(button("Compare selected").disabled).toBe(true);
    genes.forEach((gene) =>
      expect(html).toContain(`aria-label="Remove ${gene} from selection"`),
    );
    click("Export selected 7 records");
    expect(
      state.exportCsv.mock.calls[0][0].map(
        (record: ReferenceRecord) => record.gene,
      ),
    ).toEqual(genes);
    expect(
      state.reports.find((report) => report.scope === "selected")?.records
        .length,
    ).toBe(7);
  });

  it("allows deselecting at the limit but disables adding a seventh record", () => {
    const selected = state.records.slice(0, 6).map((record) => record.gene);
    const html = render(`?selected=${selected.join(",")}`);
    const inputs = Array.from(
      candidateTable(html).matchAll(/<input[^>]*>/g),
      (match) => match[0],
    );
    expect(inputs[0]).toContain('checked=""');
    expect(inputs[0]).not.toContain('disabled=""');
    expect(inputs[6]).toContain('disabled=""');
    expect(button("Export selected 6 records").disabled).toBe(false);
    expect(html).toContain(
      `href="/compare?genes=${encodeURIComponent(selected.join(","))}"`,
    );
  });

  it("does not silently omit unavailable selections from comparison or export", () => {
    const html = render("?selected=FOLR1,UNKNOWN");
    expect(html).toContain("Not in this reference: UNKNOWN");
    expect(html).toContain("none will be silently omitted");
    expect(html).toContain('aria-label="Remove UNKNOWN from selection"');
    expect(button("Compare selected").disabled).toBe(true);
    expect(button("Export selected").disabled).toBe(true);
    expect(
      state.reports.find((report) => report.scope === "selected")?.records,
    ).toEqual([]);
  });

  it("distinguishes missing RNA, observed zero and unavailable τ in actual rows", () => {
    state.records = [
      fixtureRecord("EPCAM", [10, null, 20]),
      fixtureRecord("FOLR1", [0, null, null]),
      referenceSchema.parse(profile("UNMEASURED")),
    ];
    const html = render("?cultured=exclude");
    expect(html).toContain("1 records have no measured RNA");
    expect(candidateGenes(html)).toEqual(["EPCAM", "FOLR1"]);
    expect(candidateTable(html)).toContain("1 / 2 measured");
    expect(candidateTable(html)).toContain("1 missing (non-cultured)");
    expect(candidateTable(html)).toContain(">0</td>");
    expect(candidateTable(html)).toContain("Not measured");
    expect(html).toContain("Partially measured");
    expect(candidateGenes(render("?cultured=exclude&tau=0.01"))).toEqual([]);
    expect(candidateGenes(render("?tissue=Kidney_Cortex"))).toEqual([]);
  });

  it("reports invalid or excluded URL categories distinctly from valid empty filters", () => {
    const invalid = render("?tissue=UNKNOWN");
    expect(invalid).toContain("Requested category is unavailable");
    expect(invalid).toContain('aria-invalid="true"');
    expect(invalid).not.toContain("No RNA records match these filters");
    expect(button("Export all 0 filtered records").disabled).toBe(true);
    expect(
      state.reports.find((report) => report.scope === "all_filtered")?.records,
    ).toEqual([]);
    const cultured = state.records[0].tissues.find((item) =>
      item.tissue.startsWith("Cells_"),
    )!.tissue;
    expect(render(`?tissue=${cultured}&cultured=exclude`)).toContain(
      "Requested category is unavailable",
    );
  });

  it("distinguishes empty reference, no matches, loading and errors without simulated fallback", () => {
    expect(render("?q=UNKNOWN")).toContain(
      "No RNA records match these filters",
    );
    state.records = [];
    const empty = render();
    expect(empty).toContain("No records in this bundled reference");
    expect(empty).not.toContain("No RNA records match these filters");
    state.pending = true;
    expect(render()).toContain("Loading bundled reference records");
    state.pending = false;
    state.records = evidenceCatalog().map((record) =>
      referenceSchema.parse(record),
    );
    state.error = new Error("Reference API unavailable");
    const error = render();
    expect(error).toContain("Reference data could not be loaded");
    expect(error).not.toContain("No RNA records match these filters");
    expect(candidateGenes(error)).toEqual([]);
    expect(state.reports).toEqual([]);
    click("Retry request");
    expect(state.refetch).toHaveBeenCalledOnce();
  });

  it("explains unavailable protein, antibody, druggability and clinical evidence without scores", () => {
    const html = render("?q=FOLR1");
    for (const text of [
      "Plasma-membrane localization",
      "Extracellular accessibility",
      "Reagent validation",
      "Clinical suitability",
      "No antibody clone",
      "Not measured in this release",
      "Druggability — not evaluated",
      "No supported druggability dataset is loaded",
      "No druggability or surface score is calculated",
      "Not measured is not a negative finding",
      "Availability does not establish upstream authenticity",
    ])
      expect(html).toContain(text);
    expect(html).toContain(
      `Matrix scope: all ${state.records.length} loaded reference records`,
    );
    expect(html).not.toContain("optimized panel");
    expect(html).not.toContain("Druggability score");
    expect(html).not.toContain("Antibody score");
  });
});
