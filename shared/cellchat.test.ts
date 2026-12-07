import { describe,it,expect } from "vitest";
import {cellChatInput,cellChatResult,filterEdges,edgesCsv} from "./cellchat";
const fixture={species:"human",minCells:10,genes:["A","B"],cells:Array.from({length:20},(_,i)=>"c"+i),groups:Array.from({length:20},(_,i)=>i<10?"A":"B"),expression:[Array(20).fill(1),Array(20).fill(0)]};
const result={schema:"cellsurf-cellchat-v1",species:"human",engine:"CellChat",version:"test-only",seed:2026,nboot:100,minCells:10,genes:2,cells:20,groups:{A:10,B:10},inputSha256:"a".repeat(64),normalization:"test only",edges:[{source:"A",target:"B",ligand:"L",receptor:"R",interaction_name:"L_R",pathway_name:"P",prob:0.2,pval:0.01}],pathways:[]};
describe("CellChat schema and evidence operations (synthetic unit fixtures only)",()=>{
 it("accepts aligned input",()=>expect(cellChatInput.safeParse(fixture).success).toBe(true));
 it("rejects duplicated cells and negative expression",()=>{expect(cellChatInput.safeParse({...fixture,cells:Array(20).fill("c")}).success).toBe(false);expect(cellChatInput.safeParse({...fixture,expression:[Array(20).fill(-1),Array(20).fill(2)]}).success).toBe(false);});
 it("rejects ragged input and insufficient groups",()=>{expect(cellChatInput.safeParse({...fixture,expression:[[1],[2]]}).success).toBe(false);expect(cellChatInput.safeParse({...fixture,groups:Array(20).fill("A")}).success).toBe(false);});
 it("validates result and rejects unknown groups",()=>{const x=cellChatResult.parse(result);expect(filterEdges(x,"L R","A","B","P")).toHaveLength(1);expect(filterEdges(x,"missing","","","")).toHaveLength(0);expect(cellChatResult.safeParse({...result,edges:[{...result.edges[0],target:"C"}]}).success).toBe(false);expect(edgesCsv(x.edges)).toContain('"L","R"');});
 it("preserves valid empty outputs",()=>expect(cellChatResult.safeParse({...result,edges:[]}).success).toBe(true));
});
