import { describe, expect, it } from "vitest";
import { researchReportContext } from "./researchReport";

describe("canonical report routes", () => {
  it.each([
    "/targets/folr1",
    "/TARGETS/FOLR1",
    "/targets/%66olr1",
    "/targets/FOLR1/",
  ])("normalizes the supported record URL %s", (route) => {
    expect(researchReportContext("single_record", route).route).toBe(
      "/targets/FOLR1",
    );
  });
  it.each(["/DATABASE", "/database/"])(
    "normalizes supported catalog URL %s",
    (route) => {
      expect(researchReportContext("all_filtered", route).route).toBe(
        "/database",
      );
    },
  );
  it.each([
    "https://example.org/database",
    "//example.org/database",
    "/targets/%2Fsecret",
    "/targets/%",
    "/targets/%20",
    "/other-route",
  ])("rejects unsupported or invalid route %s", (route) => {
    expect(() => researchReportContext("single_record", route)).toThrow();
  });
});
