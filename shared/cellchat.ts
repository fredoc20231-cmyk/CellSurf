import { z } from "zod";
const identifier=z.string().min(1).max(128).refine(s=>s.trim()===s && !/[\u0000-\u001f]/.test(s));
export const cellChatInput=z.object({
 species:z.enum(["human","mouse"]), minCells:z.number().int().min(10).max(100),
 genes:z.array(identifier).min(2).max(20000), cells:z.array(identifier).min(20).max(10000),
 groups:z.array(identifier).min(20).max(10000),
 expression:z.array(z.array(z.number().finite().nonnegative()).max(10000)).max(20000)
}).strict().superRefine((v,ctx)=>{
 const bad=(message:string)=>ctx.addIssue({code:"custom",message});
 if(v.genes.length*v.cells.length>2_000_000 || v.expression.length!==v.genes.length || v.expression.some(r=>r.length!==v.cells.length)) bad("Matrix dimensions invalid or exceed two million values");
 if(new Set(v.genes).size!==v.genes.length || new Set(v.cells).size!==v.cells.length || v.groups.length!==v.cells.length) bad("Identifiers must be unique and groups aligned");
 const counts=new Map<string,number>();for(const g of v.groups) counts.set(g,(counts.get(g)??0)+1);
 if(counts.size<2||counts.size>50||[...counts.values()].some(n=>n<v.minCells)) bad("Require 2–50 groups meeting minimum cell count");
 if(!v.expression.some(r=>r.some(x=>x>0))) bad("No positive expression");
});
const score=z.number().finite().nonnegative();
const probability=z.number().finite().min(0).max(1);
const pair=z.object({source:identifier,target:identifier,pathway_name:identifier,prob:score,pval:probability});
export const edgeSchema=pair.extend({ligand:identifier,receptor:identifier,interaction_name:identifier,prob:probability});
export const cellChatResult=z.object({
 schema:z.literal("cellsurf-cellchat-v1"),species:z.enum(["human","mouse"]),engine:z.literal("CellChat"),
 version:z.string().min(1),remoteSha:z.string().nullable().optional(),seed:z.literal(2026),nboot:z.literal(100),
 minCells:z.number().int().min(10).max(100),genes:z.number().int().positive(),cells:z.number().int().positive(),
 groups:z.record(z.string(),z.number().int().positive()),inputSha256:z.string().regex(/^[a-f0-9]{64}$/),
 normalization:z.string(),edges:z.array(edgeSchema).max(250000),pathways:z.array(pair).max(250000)
}).superRefine((v,ctx)=>{
 if(Object.values(v.groups).reduce((a,b)=>a+b,0)!==v.cells || Object.keys(v.groups).length<2 || Object.values(v.groups).some(n=>n<v.minCells)) ctx.addIssue({code:"custom",message:"Inconsistent cell counts"});
 for(const row of [...v.edges,...v.pathways]) if(!Object.prototype.hasOwnProperty.call(v.groups,row.source)||!Object.prototype.hasOwnProperty.call(v.groups,row.target)) {ctx.addIssue({code:"custom",message:"Unknown group in result"});break;}
});
export type CellChatResult=z.infer<typeof cellChatResult>;
export function filterEdges(result:CellChatResult,query:string,source:string,target:string,pathway:string){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
 return result.edges.filter(e=>(!source||e.source===source)&&(!target||e.target===target)&&(!pathway||e.pathway_name===pathway)&&terms.every(t=>[e.ligand,e.receptor,e.interaction_name,e.pathway_name,e.source,e.target].some(s=>s.toLowerCase().includes(t))));
}
export function edgesCsv(rows:CellChatResult["edges"]){
 const cols=["source","target","ligand","receptor","interaction_name","pathway_name","prob","pval"] as const;
 const escape=(v:string|number)=>typeof v==="number"?String(v):'"'+(/^[=+\-@\t\r]/.test(v)?"'":"")+v.replace(/"/g,'""')+'"';
 return [cols.join(","),...rows.map(r=>cols.map(c=>escape(r[c])).join(","))].join("\r\n");
}
