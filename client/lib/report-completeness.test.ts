import { afterEach, describe, expect, it, vi } from "vitest";
import { evidenceCatalog, profile, summarize } from "../../shared/evidence";
import { referenceRelease } from "../../server/reference-release";
import { referenceSchema, type ReferenceRecord } from "./reference";
import { filterCatalog } from "./catalog";
import { fetchConsistentReportRecords } from "./release";
import { researchReportContext } from "./researchReport";

afterEach(() => vi.unstubAllGlobals());
const catalog = () =>
  evidenceCatalog().map((record) => referenceSchema.parse(record));
const serve = (records: ReferenceRecord[]) =>
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify(records), {
          headers: {
            "X-CellSurf-Reference-Release": referenceRelease.releaseId,
          },
        }),
      ),
  );

describe("all-filtered report completeness", () => {
  it("rejects a newly added matching record instead of silently exporting the old subset", async () => {
    const old = catalog();
    const added = referenceSchema.parse({
      ...profile("FOLR1"),
      gene: "NEWGENE",
    });
    serve([...old, added]);
    await expect(
      fetchConsistentReportRecords(
        old,
        referenceRelease.releaseId,
        undefined,
        researchReportContext("all_filtered", "/database"),
      ),
    ).rejects.toThrow(/complete filtered result set changed/);
  });
  it("rejects a newly added record that matches an OR query", async () => {
    const old = catalog();
    const viewed = old.filter((record) => record.gene === "FOLR1");
    const added = referenceSchema.parse({
      ...profile("EPCAM"),
      gene: "FOLR1ALT",
    });
    serve([...old, added]);
    await expect(
      fetchConsistentReportRecords(
        viewed,
        referenceRelease.releaseId,
        undefined,
        researchReportContext("all_filtered", "/database", "q=FOLR1"),
      ),
    ).rejects.toThrow(/silently omitted/);
  });
  it("rejects an existing previously nonmatching gene whose new measurements pass the filter", async () => {
    const old = catalog();
    const pair = old
      .filter((record) => ["FOLR1", "EPCAM"].includes(record.gene))
      .sort((a, b) => a.all.max! - b.all.max!);
    const [low, high] = pair;
    const threshold = low.all.max! + (high.all.max! - low.all.max!) / 2;
    const filters = {
      query: "FOLR1,EPCAM",
      tissue: "",
      minTpm: threshold,
      minTau: 0,
      sort: "gene",
      excludeCultured: false,
    };
    const viewed = filterCatalog(old, filters);
    expect(viewed.map((record) => record.gene)).toEqual([high.gene]);
    // Test-only changed values, never written into the biological snapshot.
    const tissues = low.tissues.map((item) => ({
      ...item,
      tpm: high.all.max! + 1,
    }));
    const changed = referenceSchema.parse({
      ...low,
      tissues,
      all: summarize(tissues.map((item) => item.tpm)),
      normal: summarize(
        tissues
          .filter((item) => !item.tissue.startsWith("Cells_"))
          .map((item) => item.tpm),
      ),
      maximumCategory: tissues[0].tissue,
    });
    const fresh = old.map((record) =>
      record.gene === low.gene ? changed : record,
    );
    expect(filterCatalog(fresh, filters)).toHaveLength(2);
    serve(fresh);
    await expect(
      fetchConsistentReportRecords(
        viewed,
        referenceRelease.releaseId,
        undefined,
        researchReportContext(
          "all_filtered",
          "/database",
          `q=FOLR1,EPCAM&tpm=${threshold}`,
        ),
      ),
    ).rejects.toThrow(/complete filtered result set changed/);
  });
  it("checks actual filters and sort without exporting only the visible page", async () => {
    const current = catalog();
    const expected = filterCatalog(current, {
      query: "FOLR1,EPCAM",
      tissue: "",
      minTpm: 0,
      minTau: 0,
      sort: "tpm",
      excludeCultured: true,
    });
    serve(current);
    const context = researchReportContext(
      "all_filtered",
      "/database",
      "q=FOLR1,EPCAM&sort=tpm&cultured=exclude&page=2",
    );
    expect(
      await fetchConsistentReportRecords(
        expected,
        referenceRelease.releaseId,
        undefined,
        context,
      ),
    ).toEqual(expected);
  });
  it("accepts unrelated new records only when the complete matching set is unchanged", async () => {
    const old = catalog();
    const viewed = old.filter((record) => record.gene === "FOLR1");
    serve([
      ...old,
      referenceSchema.parse({ ...profile("EPCAM"), gene: "UNRELATED" }),
    ]);
    expect(
      await fetchConsistentReportRecords(
        viewed,
        referenceRelease.releaseId,
        undefined,
        researchReportContext("all_filtered", "/database", "q=FOLR1"),
      ),
    ).toEqual(viewed);
  });
  it("does not impose all-filtered scope on explicit selected-record exports", async () => {
    const current = catalog();
    const selected = current.slice(0, 1);
    serve(current);
    expect(
      await fetchConsistentReportRecords(
        selected,
        referenceRelease.releaseId,
        undefined,
        researchReportContext("selected", "/database"),
      ),
    ).toEqual(selected);
  });
  it("rejects duplicate current-catalog identifiers", async () => {
    const current = catalog();
    serve([...current, current[0]]);
    await expect(
      fetchConsistentReportRecords(
        current.slice(0, 1),
        referenceRelease.releaseId,
      ),
    ).rejects.toThrow(/duplicate gene/);
  });
});
