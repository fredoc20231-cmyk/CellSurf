import {describe,it,expect} from "vitest";
import {compareCellChat,comparisonCsv} from "./cellchat-comparison";
import type {CellChatResult} from "./cellchat";
const base:CellChatResult={schema:"cellsurf-cellchat-v1",species:"human",engine:"CellChat",version:"fixture",remoteSha:"fixture-sha",seed:2026,nboot:100,minCells:10,genes:100,cells:20,groups:{A:10,B:10},inputSha256:"a".repeat(64),normalization:"test only",edges:[],pathways:[]};
const edge={source:"A",target:"B",ligand:"L",receptor:"R",interaction_name:"LR",pathway_name:"P",prob:0.2,pval:0.01};
describe("Condition comparison (synthetic unit fixtures)",()=>{
 it("preserves missingness and computes shared deltas",()=>{const rows=compareCellChat({...base,edges:[edge,{...edge,ligand:"X"}]},{...base,inputSha256:"b".repeat(64),edges:[{...edge,prob:0.4}]});expect(rows.find(r=>r.ligand==="L")?.delta).toBeCloseTo(.2);expect(rows.find(r=>r.ligand==="X")).toMatchObject({b:null,delta:null,status:"A only"});expect(comparisonCsv(rows)).toContain("A only");});
 it("rejects identical inputs, mismatched group names and species",()=>{expect(()=>compareCellChat(base,base)).toThrow();expect(()=>compareCellChat(base,{...base,inputSha256:"b".repeat(64),groups:{A:10,C:10}})).toThrow();expect(()=>compareCellChat(base,{...base,species:"mouse",inputSha256:"b".repeat(64)})).toThrow();});
 it("rejects duplicate edge keys",()=>expect(()=>compareCellChat({...base,edges:[edge,edge]},{...base,inputSha256:"b".repeat(64)})).toThrow());
});
