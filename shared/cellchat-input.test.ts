import {describe,it,expect} from "vitest";
import {prepareCellChatTsv} from "./cellchat-input";
const cells=Array.from({length:20},(_,i)=>"C"+i);
const expr=["gene",...cells].join("\t")+"\n"+["L",...cells.map(()=>1)].join("\t")+"\n"+["R",...cells.map(()=>2)].join("\t");
const meta="cell\tgroup\n"+cells.map((c,i)=>c+"\t"+(i<10?"A":"B")).reverse().join("\n");
describe("TSV input preparation (unit fixtures only)",()=>{
 it("aligns by identifier, not row order",()=>{const r=prepareCellChatTsv(expr,meta,"human",10);expect(r.groups[0]).toBe("A");expect(r.groups[19]).toBe("B");expect(r.expression[1][0]).toBe(2);});
 it("rejects missing or duplicated metadata",()=>{expect(()=>prepareCellChatTsv(expr,meta+"\nC0\tA","human",10)).toThrow();expect(()=>prepareCellChatTsv(expr,meta.replace("C0\tA","X\tA"),"human",10)).toThrow();});
 it("rejects nonnumeric and ragged rows",()=>{expect(()=>prepareCellChatTsv(expr.replace("L\t1","L\tNA"),meta,"human",10)).toThrow();expect(()=>prepareCellChatTsv(expr+"\nX\t1",meta,"human",10)).toThrow();});
});
