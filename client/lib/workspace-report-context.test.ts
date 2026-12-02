import { describe, expect, it } from "vitest";
import { researchReportContext } from "./researchReport";

describe("functional workspace report contexts", () => {
  it("captures a measured-visualization selection and scale, not unrelated URL values", () => {
    expect(
      researchReportContext(
        "comparison",
        "/visualizations",
        "genes=FOLR1,EPCAM&scale=log1p&view=heatmap&cultured=exclude&token=PRIVATE&patient=PRIVATE",
      ),
    ).toEqual({
      scope: "comparison",
      route: "/visualizations",
      parameters: {
        genes: "FOLR1,EPCAM",
        scale: "log1p",
        view: "heatmap",
        cultured: "exclude",
      },
    });
  });
  it("captures complete candidate filtering without a page-only export context", () => {
    const result = researchReportContext(
      "all_filtered",
      "/surface-explorer",
      "q=FOLR1&tpm=5&tau=0.5&sort=tpm&selected=FOLR1&page=2",
    );
    expect(result.route).toBe("/surface-explorer");
    expect(result.parameters).toEqual({
      q: "FOLR1",
      tpm: "5",
      tau: "0.5",
      sort: "tpm",
      selected: "FOLR1",
    });
    expect(result.parameters).not.toHaveProperty("page");
  });
  it.each(["/analysis", "/evidence", "/visualizations", "/surface-explorer"])(
    "supports the canonical public route %s",
    (route) => {
      expect(
        researchReportContext("selected", route.toUpperCase() + "/").route,
      ).toBe(route);
    },
  );
  it("still rejects unrelated or external routes", () => {
    expect(() =>
      researchReportContext("selected", "https://example.org/visualizations"),
    ).toThrow();
    expect(() => researchReportContext("selected", "/admin/private")).toThrow();
  });
});
