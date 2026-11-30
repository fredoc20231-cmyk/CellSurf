import {describe,it,expect} from "vitest";
import {prioritize,comparePair} from "./prioritization";
const rows = [
{patient:"T1",group:"tumor",gene:"A",tpm:20},{patient:"T2",group:"tumor",gene:"A",tpm:20},
{patient:"T1",group:"tumor",gene:"B",tpm:20},{patient:"T2",group:"tumor",gene:"B",tpm:0},
{patient:"N1",group:"normal",gene:"A",tpm:0},{patient:"N2",group:"normal",gene:"A",tpm:0},
{patient:"N1",group:"normal",gene:"B",tpm:10},{patient:"N2",group:"normal",gene:"B",tpm:10},
{patient:"T3",group:"tumor",gene:"A",tpm:20}];
const fixture={study:"synthetic",release:"test",processing:"test",rows};
describe("exploratory prioritization",()=>{
it("excludes insufficient data",()=>{expect(prioritize(fixture,10,20).results.every(x=>x.status==="insufficient")).toBe(true);});
it("detects dominance",()=>{expect(prioritize(fixture,10,2).results.map(x=>x.status)).toEqual(["pareto","dominated"]);});
it("uses complete cases with explicit missingness",()=>{const p=comparePair(fixture,"A","B",10,10);expect(p.tumor).toMatchObject({n:2,incomplete:1,and:{count:1,fraction:.5},or:{count:2,fraction:1}});expect(p.normal.and.fraction).toBe(0);});
it("does not infer joint expression with no complete pairs",()=>{expect(comparePair(fixture,"A","C",10,10).tumor.or.fraction).toBeNull();});
it("rejects identical genes",()=>{expect(()=>comparePair(fixture,"A","A",10,10)).toThrow();});
});
