import {describe,it,expect} from "vitest";
import {analyzeCohort,parseCohort,quantile,wilson} from "./cohort";
const fixture={study:"synthetic unit test",release:"test",processing:"test",rows:[{patient:"a",gene:"FOLR1",group:"tumor",tpm:9},{patient:"b",gene:"FOLR1",group:"tumor",tpm:11},{patient:"c",gene:"FOLR1",group:"normal",tpm:1}]};
describe("cohort analysis",()=>{
it("computes observed prevalence and contrast",()=>{const a=analyzeCohort(fixture,10).results[0];expect(a).toMatchObject({tumorN:2,normalN:1,tumorMedian:10,normalQ95:1,prevalence:.5});expect(a.contrast).toBeCloseTo(Math.log2(5.5));});
it("rejects duplicates and missing metadata",()=>{expect(()=>parseCohort({...fixture,rows:[...fixture.rows,fixture.rows[0]]})).toThrow();expect(()=>parseCohort({...fixture,release:""})).toThrow();});
it("does not invent controls",()=>{expect(analyzeCohort({...fixture,rows:fixture.rows.slice(0,2)},10).results[0].contrast).toBeNull();});
it("computes quantiles and intervals",()=>{expect(quantile([0,10],.95)).toBeCloseTo(9.5);expect(wilson(0,0)).toBeNull();expect(wilson(1,2)![0]).toBeCloseTo(.0945,3);});
});
