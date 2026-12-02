import { describe, expect, it } from "vitest";
import { evidenceCatalog } from "../../shared/evidence";
import { filterCatalog, readBoundedNumber } from "./catalog";
import { csvCell, referenceSchema } from "./reference";

const records = evidenceCatalog().map((record) =>
  referenceSchema.parse(record),
);
const defaults = {
  query: "",
  tissue: "",
  minTpm: 0,
  minTau: 0,
  sort: "gene",
  excludeCultured: false,
};
describe("reference catalog controls", () => {
  it("searches case-insensitively and treats a gene list as OR", () => {
    expect(
      filterCatalog(records, { ...defaults, query: "folr1,epcam" }).map(
        (record) => record.gene,
      ),
    ).toEqual(["EPCAM", "FOLR1"]);
  });
  it("does not invent an unknown gene", () =>
    expect(filterCatalog(records, { ...defaults, query: "UNKNOWN" })).toEqual(
      [],
    ));
  it("applies measured category TPM filters", () => {
    const result = filterCatalog(records, {
      ...defaults,
      tissue: "Lung",
      minTpm: 100,
    });
    expect(
      result.every(
        (record) =>
          record.tissues.find((tissue) => tissue.tissue === "Lung")!.tpm! >=
          100,
      ),
    ).toBe(true);
    expect(
      filterCatalog(records, { ...defaults, tissue: "unknown-category" }),
    ).toEqual([]);
  });
  it("sorts specificity deterministically", () => {
    const result = filterCatalog(records, {
      ...defaults,
      sort: "tau",
      excludeCultured: true,
    });
    expect(result[0].normal.tau).toBeGreaterThanOrEqual(result[1].normal.tau!);
  });
  it("bounds numeric URL inputs and rejects non-finite values", () => {
    expect(readBoundedNumber("Infinity", 0, 0, 1)).toBe(0);
    expect(readBoundedNumber("NaN", 0, 0, 1)).toBe(0);
    expect(readBoundedNumber("-10", 0, 0, 1)).toBe(0);
    expect(readBoundedNumber("2", 0, 0, 1)).toBe(1);
    expect(readBoundedNumber("", 1, 0, 10)).toBe(1);
  });
  it("quotes CSV and neutralizes spreadsheet formulas", () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("=HYPERLINK(1)")).toBe('"\'=HYPERLINK(1)"');
    expect(csvCell(null)).toBe('""');
    expect(csvCell(0)).toBe('"0"');
  });
  it("rejects invalid upstream measurement shapes", () => {
    expect(() =>
      referenceSchema.parse({
        ...records[0],
        tissues: [{ tissue: "x", tpm: -1 }],
      }),
    ).toThrow();
  });
});
