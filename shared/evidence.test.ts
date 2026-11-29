import { describe,it,expect } from "vitest";
import { summarize,profile,evidenceCatalog,sensitivity } from "./evidence";
describe("reference evidence",()=>{
  it("handles specificity boundaries",()=>{expect(summarize([1,1,1]).tau).toBe(0);expect(summarize([0,1,0]).tau).toBe(1);expect(summarize([0,0]).tau).toBeNull();expect(()=>summarize([-1])).toThrow();});
  it("reproduces bundled coverage and sensitivity",()=>{expect(evidenceCatalog()).toHaveLength(41);expect(evidenceCatalog().every(p=>p.all.n===54&&p.normal.n===52)).toBe(true);expect(sensitivity(.9,50)).toMatchObject({eligible:24,aboveBoth:19});});
  it("does not invent absent genes",()=>{expect(profile("UNKNOWN").all.tau).toBeNull();expect(profile("UNKNOWN").status).toBe("missing");expect(profile("constructor").all.n).toBe(0);});
  it("reproduces FOLR1",()=>{expect(profile("folr1").all.tau).toBeCloseTo(.955,3);});
});
