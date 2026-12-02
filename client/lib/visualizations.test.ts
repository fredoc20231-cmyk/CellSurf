import { describe, expect, it } from "vitest";
import {
  evidenceCatalog as bundledCatalog,
  profile as bundledProfile,
} from "../../shared/evidence";
import { referenceSchema } from "./reference";
import {
  domainTicks,
  exactTpm,
  heatmapColor,
  heatmapTextColor,
  mappedFraction,
  MISSING_COLOR,
  resolveVisualizationControls,
  transformedTpm,
  visualizationDomain,
  visualizationRows,
  visualizationSearchParams,
} from "./visualizations";

const profile = (gene: string) => referenceSchema.parse(bundledProfile(gene));
const catalog = bundledCatalog().map((record) => referenceSchema.parse(record));
const resolve = (query: string, records = catalog) =>
  resolveVisualizationControls(new URLSearchParams(query), records);

describe("visualization URL controls", () => {
  it("derives a real available default, preferring FOLR1", () => {
    expect(resolve("").controls).toEqual({
      genes: ["FOLR1"],
      excludeCultured: false,
      scale: "linear",
      view: "profile",
    });
    const other = catalog.filter((record) => record.gene !== "FOLR1");
    expect(resolve("", other).controls.genes).toEqual([other[0].gene]);
    expect(resolve("", []).controls.genes).toEqual([]);
    expect(resolve("", [profile("UNKNOWN")]).available).toEqual([]);
  });
  it("normalizes gene case/whitespace and deduplicates without dropping unique records", () => {
    const result = resolve(
      "genes=folr1,%20EPCAM,folr1&view=heatmap&scale=log1p&cultured=exclude",
    );
    expect(result.errors).toEqual([]);
    expect(result.controls).toEqual({
      genes: ["FOLR1", "EPCAM"],
      view: "heatmap",
      scale: "log1p",
      excludeCultured: true,
    });
    expect(result.records.map((record) => record.gene)).toEqual([
      "FOLR1",
      "EPCAM",
    ]);
  });
  it("preserves an intentional empty selection instead of falling back", () => {
    expect(resolve("genes=").records).toEqual([]);
    expect(resolve("genes=").errors).toEqual([]);
  });
  it("fails closed for unknown genes even alongside a valid gene", () => {
    const result = resolve("genes=FOLR1,UNKNOWN&view=heatmap");
    expect(result.errors.join(" ")).toContain(
      "Not in this bundled reference: UNKNOWN",
    );
    expect(result.controls.genes).toEqual(["FOLR1", "UNKNOWN"]);
    expect(result.records).toEqual([]);
  });
  it("rejects malformed gene identifiers", () => {
    expect(resolve("genes=%3Cscript%3E").errors.join(" ")).toContain(
      "Invalid gene identifier",
    );
    expect(resolve(`genes=${"A".repeat(65)}`).records).toEqual([]);
  });
  it("accepts exactly six heatmap genes, but rejects seven without truncation", () => {
    const genes = catalog.slice(0, 7).map((record) => record.gene);
    expect(
      resolve(`genes=${genes.slice(0, 6).join(",")}&view=heatmap`).records,
    ).toHaveLength(6);
    const result = resolve(`genes=${genes.join(",")}&view=heatmap`);
    expect(result.controls.genes).toHaveLength(7);
    expect(result.errors.join(" ")).toContain("more than six genes");
    expect(result.records).toEqual([]);
  });
  it("rejects multiple profile genes instead of silently choosing one", () => {
    const result = resolve("genes=FOLR1,EPCAM&view=profile");
    expect(result.errors.join(" ")).toContain("exactly one gene");
    expect(result.records).toEqual([]);
  });
  it.each([
    "view=umap",
    "scale=log2",
    "cultured=unknown",
    "view=profile&view=heatmap",
    `genes=${"A".repeat(4097)}`,
  ])("rejects unsupported or ambiguous controls: %s", (query) => {
    expect(resolve(query).errors.length).toBeGreaterThan(0);
    expect(resolve(query).records).toEqual([]);
  });
  it("writes all controls explicitly and round-trips them while preserving unrelated URL keys", () => {
    const controls = resolve(
      "genes=FOLR1,EPCAM&view=heatmap&scale=log1p&cultured=exclude",
    ).controls;
    const params = visualizationSearchParams(
      new URLSearchParams("q=research&view=profile&view=heatmap"),
      controls,
    );
    expect(params.getAll("view")).toEqual(["heatmap"]);
    expect(params.get("q")).toBe("research");
    expect(params.get("genes")).toBe("FOLR1,EPCAM");
    expect(resolveVisualizationControls(params, catalog).controls).toEqual(
      controls,
    );
    expect(resolveVisualizationControls(params, catalog).errors).toEqual([]);
    const cleared = visualizationSearchParams(params, {
      ...controls,
      genes: [],
    });
    expect(cleared.get("genes")).toBe("");
    expect(
      resolveVisualizationControls(cleared, catalog).controls.genes,
    ).toEqual([]);
  });
});

describe("deterministic RNA matrix and missingness", () => {
  it("retains every selected record category and actual numeric value in reference order", () => {
    const records = [profile("FOLR1"), profile("EPCAM")];
    const rows = visualizationRows(records, false);
    expect(rows.map((row) => row.category)).toEqual(
      records[0].tissues.map((item) => item.tissue),
    );
    rows.forEach((row) =>
      row.values.forEach((value, index) =>
        expect(value).toBe(
          records[index].tissues.find((item) => item.tissue === row.category)
            ?.tpm ?? null,
        ),
      ),
    );
  });
  it("excludes only cultured categories without mutating exportable records", () => {
    const records = [profile("FOLR1"), profile("EPCAM")];
    const before = JSON.stringify(records);
    const rows = visualizationRows(records, true);
    expect(rows.length).toBeLessThan(records[0].tissues.length);
    expect(rows.every((row) => !row.category.startsWith("Cells_"))).toBe(true);
    expect(JSON.stringify(records)).toBe(before);
    expect(
      records[0].tissues.some((item) => item.tissue.startsWith("Cells_")),
    ).toBe(true);
  });
  it("unions differing category sets and preserves absent/null observations separately from zero", () => {
    // Deliberately partial unit fixtures test adapter missingness, not production reference data.
    const records = [
      {
        ...profile("FOLR1"),
        tissues: [
          { tissue: "A", tpm: 0 },
          { tissue: "B", tpm: null },
        ],
      },
      { ...profile("EPCAM"), tissues: [{ tissue: "C", tpm: 5 }] },
    ];
    expect(visualizationRows(records, false)).toEqual([
      { category: "A", values: [0, null] },
      { category: "B", values: [null, null] },
      { category: "C", values: [null, 5] },
    ]);
  });
  it("prints round-trip values without rounding and never renders missing as zero", () => {
    expect(exactTpm(0)).toBe("0");
    expect(exactTpm(1.23456789123)).toBe("1.23456789123");
    expect(Number(exactTpm(Number.MIN_VALUE))).toBe(Number.MIN_VALUE);
    expect(exactTpm(null)).toBe("Not measured");
    expect(exactTpm(undefined)).toBe("Not measured");
  });
});

describe("bounded numeric domains", () => {
  it("uses a common zero-based maximum across ALL shown gene/category cells", () => {
    const domain = visualizationDomain([0, 5, 100, null], "linear");
    expect(domain).toEqual({
      scale: "linear",
      maxTpm: 100,
      maxMapped: 100,
      measured: 3,
      missing: 1,
      zeros: 1,
    });
    expect(mappedFraction(5, domain)).toBe(0.05);
    expect(mappedFraction(100, domain)).toBe(1);
    expect(domainTicks(domain).map((tick) => tick.tpm)).toEqual([0, 50, 100]);
  });
  it("uses natural log1p without modifying actual TPM or using log10/log2", () => {
    const domain = visualizationDomain([0, 3, 15, null], "log1p");
    expect(domain.maxMapped).toBe(Math.log1p(15));
    expect(transformedTpm(3, "log1p")).toBe(Math.log(4));
    expect(mappedFraction(3, domain)).toBeCloseTo(0.5, 14);
    expect(domainTicks(domain)[1].tpm).toBeCloseTo(3, 14);
    expect(domainTicks(domain)[2].tpm).toBe(15);
    expect(exactTpm(3)).toBe("3");
  });
  it.each(["linear", "log1p"] as const)(
    "distinguishes all-missing and all-zero %s domains without NaN or false legend ranges",
    (scale) => {
      const missing = visualizationDomain([null, undefined], scale);
      expect(missing.maxTpm).toBeNull();
      expect(missing.measured).toBe(0);
      expect(mappedFraction(null, missing)).toBeNull();
      expect(domainTicks(missing)).toEqual([]);
      const zero = visualizationDomain([0, 0, null], scale);
      expect(zero.maxTpm).toBe(0);
      expect(zero.zeros).toBe(2);
      expect(mappedFraction(0, zero)).toBe(0);
      expect(mappedFraction(null, zero)).toBeNull();
      expect(domainTicks(zero)).toEqual([{ fraction: 0, mapped: 0, tpm: 0 }]);
    },
  );
  it.each(["linear", "log1p"] as const)(
    "stays finite and bounded for extreme valid values on %s",
    (scale) => {
      const values = [0, Number.MIN_VALUE, 1, Number.MAX_VALUE];
      const domain = visualizationDomain(values, scale);
      expect(Number.isFinite(domain.maxMapped)).toBe(true);
      values.forEach((value) => {
        const fraction = mappedFraction(value, domain)!;
        expect(Number.isFinite(fraction)).toBe(true);
        expect(fraction).toBeGreaterThanOrEqual(0);
        expect(fraction).toBeLessThanOrEqual(1);
      });
      expect(mappedFraction(Number.MAX_VALUE, domain)).toBe(1);
    },
  );
  it("handles large iterables without argument-spread limits", () => {
    function* values() {
      for (let index = 0; index < 150_000; index++) yield index;
    }
    expect(visualizationDomain(values(), "linear").maxTpm).toBe(149_999);
  });
  it.each([-1, Infinity, -Infinity, NaN])(
    "rejects invalid numeric measurements rather than calling them missing: %s",
    (value) => {
      expect(() => visualizationDomain([value], "linear")).toThrow(
        "finite and nonnegative",
      );
      expect(() => exactTpm(value)).toThrow();
      expect(() => transformedTpm(value, "log1p")).toThrow();
      expect(() =>
        mappedFraction(value, visualizationDomain([1], "linear")),
      ).toThrow();
    },
  );
  it("bounds visual intensities and keeps missing gray distinct from observed zero", () => {
    expect(heatmapColor(null)).toBe(MISSING_COLOR);
    expect(heatmapColor(0)).toBe("rgb(240, 253, 250)");
    expect(heatmapColor(1)).toBe("rgb(0, 109, 119)");
    expect(heatmapColor(-3)).toBe(heatmapColor(0));
    expect(heatmapColor(4)).toBe(heatmapColor(1));
    expect(() => heatmapColor(NaN)).toThrow();
    expect(() => heatmapTextColor(Infinity)).toThrow();
    expect(mappedFraction(99, visualizationDomain([1], "linear"))).toBe(1);
  });
  it("has contrast-safe numeric labels across the full color ramp", () => {
    function luminance(rgb: number[]) {
      return rgb
        .map((value) => value / 255)
        .map((value) =>
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
        )
        .reduce(
          (sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index],
          0,
        );
    }
    for (let index = 0; index <= 1000; index++) {
      const fraction = index / 1000;
      const background = luminance(
        heatmapColor(fraction).match(/\d+/g)!.map(Number),
      );
      const foreground = heatmapTextColor(fraction) === "#ffffff" ? 1 : 0;
      const contrast =
        (Math.max(foreground, background) + 0.05) /
        (Math.min(foreground, background) + 0.05);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    }
  });
});
