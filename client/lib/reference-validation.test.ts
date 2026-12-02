import { describe, expect, it } from "vitest";
import { evidenceCatalog, profile } from "../../shared/evidence";
import { referenceSchema } from "./reference";

describe("reference response scientific consistency", () => {
  it("accepts every real bundled record and an explicitly missing record", () => {
    for (const record of evidenceCatalog())
      expect(referenceSchema.safeParse(record).success).toBe(true);
    expect(referenceSchema.safeParse(profile("NOT_PRESENT")).success).toBe(
      true,
    );
  });
  it("rejects duplicate tissue categories", () => {
    const record = profile("FOLR1");
    record.tissues[1].tissue = record.tissues[0].tissue;
    expect(referenceSchema.safeParse(record).success).toBe(false);
  });
  it.each([NaN, Infinity, -1])("rejects invalid TPM %s", (value) => {
    const record = profile("FOLR1");
    record.tissues[0].tpm = value;
    expect(referenceSchema.safeParse(record).success).toBe(false);
  });
  it("rejects incorrect counts, maximum, tau and maximum category", () => {
    for (const change of [
      (value: ReturnType<typeof profile>) => {
        value.all.n += 1;
      },
      (value: ReturnType<typeof profile>) => {
        value.normal.max = (value.normal.max ?? 0) + 1;
      },
      (value: ReturnType<typeof profile>) => {
        value.all.tau = 0;
      },
      (value: ReturnType<typeof profile>) => {
        value.maximumCategory = "NOT_A_CATEGORY";
      },
    ]) {
      const record = profile("FOLR1");
      change(record);
      expect(referenceSchema.safeParse(record).success).toBe(false);
    }
  });
  it("does not let missing records masquerade as measured RNA", () => {
    const record = profile("FOLR1");
    record.status = "missing";
    expect(referenceSchema.safeParse(record).success).toBe(false);
  });
  it("rejects unsupported identifiers and mislabeled units", () => {
    const record = profile("FOLR1");
    expect(
      referenceSchema.safeParse({ ...record, gene: "<script>" }).success,
    ).toBe(false);
    expect(
      referenceSchema.safeParse({
        ...record,
        units: "surface protein abundance",
      }).success,
    ).toBe(false);
  });
});
