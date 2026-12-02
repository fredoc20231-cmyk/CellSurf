import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CohortWorkspace } from "./CohortWorkspace";
import { ReferenceEvidence } from "./ReferenceEvidence";
import { CohortTable, PairTable } from "./AnalysisTables";
import { formatNumber, formatInterval } from "./ScientificUI";
import { SYNTHETIC_TEMPLATE } from "./localAnalysis";
import { analyzeCohort } from "@shared/cohort";
import { comparePair } from "@shared/prioritization";

describe("scientific display and semantic controls", () => {
  it("never renders missing or nonfinite values as zero", () => {
    for (const value of [null, undefined, NaN, Infinity, -Infinity]) {
      expect(formatNumber(value)).toBe("Not available");
    }
    expect(formatNumber(0)).toBe("0.00");
    expect(formatInterval(null)).toBe("Not available");
  });

  it("labels local controls, explains privacy and disables export without data", () => {
    const html = renderToStaticMarkup(<CohortWorkspace />);
    for (const id of [
      "cohort-file",
      "cohort-cutoff",
      "cohort-min-n",
      "pair-a",
      "pair-b",
    ]) {
      expect(html).toContain(`for="${id}"`);
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain("No server upload.");
    expect(html).toContain("No cohort file loaded.");
    expect(html).toContain("Synthetic example only");
    expect(html).toContain('id="cohort-analysis"');
    const exportButton = html.match(
      /<button[^>]*aria-describedby="aggregate-export-help aggregate-export-status"[^>]*>/,
    )?.[0];
    expect(exportButton).toContain('disabled=""');
    expect(html).toContain("missing either or both selected gene measurements");
  });

  it("provides reference units, accessible tables and labeled threshold inputs", () => {
    const html = renderToStaticMarkup(<ReferenceEvidence />);
    for (const id of ["reference-gene", "reference-tau", "reference-tpm"]) {
      expect(html).toContain(`for="${id}"`);
    }
    expect(html).toContain("Median TPM");
    expect(html).toContain("scope=" + '"col"');
    expect(html).toContain("role=" + '"region"');
    expect(html).toContain("not independently authenticated");
  });

  it("marks undefined cohort summaries and zero-complete pair fractions unavailable", () => {
    const source = {
      ...SYNTHETIC_TEMPLATE,
      rows: SYNTHETIC_TEMPLATE.rows.filter(
        (row) => row.group === "tumor" && row.gene === "FOLR1",
      ),
    };
    const cohort = analyzeCohort(source, 10);
    expect(renderToStaticMarkup(<CohortTable analysis={cohort} />)).toContain(
      "Not available",
    );
    const pair = comparePair(source, "FOLR1", "EPCAM", 10, 10);
    const html = renderToStaticMarkup(<PairTable pair={pair} />);
    expect(html).toContain("Not available");
    expect(html).not.toContain("NaN");
    expect(html).toContain("Complete n");
    expect(html).toContain("Incomplete n");
  });
});
