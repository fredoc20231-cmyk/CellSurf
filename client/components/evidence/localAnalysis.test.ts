import { describe, expect, it, vi } from "vitest";
import { analyzeCohort } from "@shared/cohort";
import { comparePair, prioritize } from "@shared/prioritization";
import {
  aggregateExport,
  LatestCohortReader,
  MAX_FILE_BYTES,
  minimumPatients,
  positiveThreshold,
  SYNTHETIC_TEMPLATE,
} from "./localAnalysis";

function deferred<T>() {
  let resolve: (value: T) => void;
  let reject: (error: unknown) => void;
  const promise = new Promise<T>((success, failure) => {
    resolve = success;
    reject = failure;
  });
  return { promise, resolve: resolve!, reject: reject! };
}

function file(text = JSON.stringify(SYNTHETIC_TEMPLATE), name = "local.json") {
  return { name, size: text.length, text: async () => text };
}

describe("Evidence numeric controls", () => {
  it.each(["", " ", "NaN", "Infinity", "-Infinity", "1e999", "0", "-1", "abc"])(
    "rejects invalid positive TPM threshold %s",
    (value) => {
      expect(positiveThreshold(value)).toBeNull();
    },
  );
  it.each([
    "",
    " ",
    "NaN",
    "Infinity",
    "1e999",
    "1",
    "2.5",
    "-2",
    "9007199254740992",
  ])("rejects invalid minimum patient count %s", (value) => {
    expect(minimumPatients(value)).toBeNull();
  });
  it("accepts finite positive TPM and safe whole sample counts", () => {
    expect(positiveThreshold("0.01")).toBe(0.01);
    expect(positiveThreshold("1e2")).toBe(100);
    expect(minimumPatients("2")).toBe(2);
    expect(minimumPatients("20")).toBe(20);
  });
});

describe("latest local cohort file read", () => {
  it("accepts the synthetic schema and strips unsupported JSON properties", async () => {
    const reader = new LatestCohortReader();
    const input = {
      ...SYNTHETIC_TEMPLATE,
      secret: "do not retain",
      rows: SYNTHETIC_TEMPLATE.rows.map((row) => ({ ...row, extra: "unused" })),
    };
    const result = await reader.read(file(JSON.stringify(input)));
    expect(result?.data).toEqual(SYNTHETIC_TEMPLATE);
    expect(result?.filename).toBe("local.json");
  });

  it("prevents an older successful read from replacing a newer file", async () => {
    const reader = new LatestCohortReader();
    const oldText = deferred<string>();
    const old = reader.read({
      name: "old.json",
      size: 100,
      text: () => oldText.promise,
    });
    const current = await reader.read(file(undefined, "new.json"));
    oldText.resolve(JSON.stringify(SYNTHETIC_TEMPLATE));
    expect(await old).toBeNull();
    expect(current?.filename).toBe("new.json");
  });

  it("suppresses errors from superseded reads", async () => {
    const reader = new LatestCohortReader();
    const oldText = deferred<string>();
    const old = reader.read({
      name: "old.json",
      size: 100,
      text: () => oldText.promise,
    });
    await reader.read(file());
    oldText.reject(new Error("old file read failed"));
    expect(await old).toBeNull();
  });

  it("invalidates old data even when the newer file is invalid", async () => {
    const reader = new LatestCohortReader();
    const oldText = deferred<string>();
    const old = reader.read({
      name: "old.json",
      size: 100,
      text: () => oldText.promise,
    });
    await expect(reader.read(file("invalid JSON"))).rejects.toThrow(
      /not valid JSON/,
    );
    oldText.resolve(JSON.stringify(SYNTHETIC_TEMPLATE));
    expect(await old).toBeNull();
  });

  it("Clear or unmount invalidates a pending read", async () => {
    const reader = new LatestCohortReader();
    const text = deferred<string>();
    const pending = reader.read({
      name: "local.json",
      size: 100,
      text: () => text.promise,
    });
    reader.invalidate();
    text.resolve(JSON.stringify(SYNTHETIC_TEMPLATE));
    expect(await pending).toBeNull();
  });

  it("rejects oversized files without reading their contents", async () => {
    const reader = new LatestCohortReader();
    const text = vi.fn(async () => "{}");
    await expect(
      reader.read({ name: "big.json", size: MAX_FILE_BYTES + 1, text }),
    ).rejects.toThrow(/10 MB/);
    expect(text).not.toHaveBeenCalled();
  });

  it("reports supported-schema errors accessibly instead of accepting arbitrary JSON", async () => {
    const reader = new LatestCohortReader();
    await expect(reader.read(file("{}"))).rejects.toThrow(
      /Study, release and processing/,
    );
    await expect(reader.read(file("null"))).rejects.toThrow();
  });
});

describe("aggregate export privacy and reproducibility", () => {
  it("includes settings, source metadata and selected pair, never patient rows", () => {
    const cohort = analyzeCohort(SYNTHETIC_TEMPLATE, 10);
    const frontier = prioritize(SYNTHETIC_TEMPLATE, 10, 2);
    const pair = comparePair(SYNTHETIC_TEMPLATE, "FOLR1", "EPCAM", 10, 10);
    const exported = aggregateExport({
      cohort,
      frontier,
      pair,
      minN: 2,
      sourceBytes: 1234,
    });
    expect(exported.source).toMatchObject({
      study: SYNTHETIC_TEMPLATE.study,
      release: SYNTHETIC_TEMPLATE.release,
      processing: SYNTHETIC_TEMPLATE.processing,
      independentlyVerified: false,
      bytes: 1234,
    });
    expect(exported.settings).toMatchObject({
      thresholdTPM: 10,
      pseudocountTPM: 1,
      minNPerGroup: 2,
      selectedPair: {
        geneA: "FOLR1",
        geneB: "EPCAM",
        thresholdATPM: 10,
        thresholdBTPM: 10,
      },
    });
    const json = JSON.stringify(exported);
    for (const row of SYNTHETIC_TEMPLATE.rows)
      expect(json).not.toContain(row.patient);
    expect(json).not.toContain('"rows"');
    expect(json).not.toContain('"filename"');
  });

  it("preserves undefined statistics as null and explicitly records no selected pair", () => {
    const source = {
      ...SYNTHETIC_TEMPLATE,
      rows: SYNTHETIC_TEMPLATE.rows.filter((row) => row.group === "tumor"),
    };
    const cohort = analyzeCohort(source, 10);
    const frontier = prioritize(source, 10, 20);
    const exported = aggregateExport({
      cohort,
      frontier,
      pair: null,
      minN: 20,
      sourceBytes: 100,
    });
    const parsed = JSON.parse(JSON.stringify(exported));
    expect(parsed.settings.selectedPair).toBeNull();
    expect(parsed.cohort.results[0].normalQ95).toBeNull();
    expect(parsed.cohort.results[0].contrast).toBeNull();
  });
});
