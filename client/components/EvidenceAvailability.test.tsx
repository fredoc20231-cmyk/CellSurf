import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EvidenceAvailability } from "./EvidenceAvailability";

const render = (
  measurements: { tpm?: number | null }[],
  variant: "compact" | "matrix" = "matrix",
) =>
  renderToStaticMarkup(
    <EvidenceAvailability measurements={measurements} variant={variant} />,
  );

const domains = [
  "RNA expression",
  "Plasma-membrane localization",
  "Extracellular accessibility",
  "Reagent validation",
  "Clinical suitability",
];

describe("evidence availability", () => {
  it("separates available RNA observations from all unmeasured evidence domains", () => {
    const html = render([{ tpm: 12 }, { tpm: 0 }]);
    for (const domain of domains) expect(html).toContain(domain);
    expect(html).toContain("2 of 2 category measurements are present");
    expect(html).toContain("Available in this release");
    expect(html.match(/Not measured in this release/g)).toHaveLength(4);
    expect(html).toContain("Not measured is not a negative finding");
    expect(html).toContain("upstream authenticity");
    expect(html).toContain("measured zero is an observation");
    expect(html).not.toContain("Verified");
    expect(html).not.toContain("score");
  });

  it("reports partial RNA availability instead of silently treating missing values as zero", () => {
    const html = render([{ tpm: 0 }, { tpm: null }, {}]);
    expect(html).toContain("Partially measured");
    expect(html).toContain("1 of 3 category measurements are present");
    expect(html).not.toContain("Available in this release");
  });

  it("never implies RNA availability for an empty or entirely missing record", () => {
    for (const measurements of [
      [],
      [{ tpm: null }],
      [{ tpm: NaN }, { tpm: Infinity }],
    ]) {
      const html = render(measurements);
      expect(html.match(/Not measured in this release/g)).toHaveLength(5);
      expect(html).not.toContain("Available in this release");
      expect(html).not.toContain("Partially measured");
      expect(html).toContain(
        `0 of ${measurements.length} category measurements are present`,
      );
    }
  });

  it("provides scoped table headers, a caption, and keyboard-accessible scrolling", () => {
    const html = render([{ tpm: 1 }]);
    expect(html).toContain("<caption");
    expect(html.match(/scope="col"/g)).toHaveLength(3);
    expect(html.match(/scope="row"/g)).toHaveLength(5);
    expect(html).toContain('role="region"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-describedby="');
    expect(html).toContain(
      "normal-tissue RNA is not a safety assessment".replace(
        "normal",
        "Normal",
      ),
    );
  });

  it("provides a concise labeled catalog overview without verification badges or action controls", () => {
    const html = render([{ tpm: 1 }, { tpm: null }], "compact");
    expect(html).toContain("<section");
    expect(html).toContain('aria-labelledby="');
    expect(html).toContain("<dl");
    for (const domain of domains) expect(html).toContain(domain);
    expect(html).toContain("Partially measured");
    expect(html).toContain("Availability is not verification.");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("<table");
  });
});
