import {describe,it,expect} from "vitest";
import {aggregateCommunication} from "./cellchat-network";
const edge={source:"A",target:"B",ligand:"L",receptor:"R",interaction_name:"LR",pathway_name:"P",prob:.2,pval:.01};
describe("Directed network aggregation (unit fixtures)",()=>{it("preserves direction and sums reported weights",()=>{const r=aggregateCommunication([edge,{...edge,ligand:"X",prob:.3},{...edge,source:"B",target:"A"}]);expect(r).toHaveLength(2);expect(r[0]).toMatchObject({source:"A",target:"B",count:2,weight:.5});expect(r[1]).toMatchObject({source:"B",target:"A",count:1,weight:.2});});it("never invents edges",()=>expect(aggregateCommunication([])).toEqual([]));});
