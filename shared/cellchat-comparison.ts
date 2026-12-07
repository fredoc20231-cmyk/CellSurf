import type { CellChatResult } from "./cellchat";
type Edge=CellChatResult["edges"][number];
type Row={source:string;target:string;ligand:string;receptor:string;interaction:string;pathway:string;a:number|null;b:number|null;delta:number|null;status:"shared"|"A only"|"B only"};
const key=(e:Edge)=>JSON.stringify([e.source,e.target,e.ligand,e.receptor,e.interaction_name,e.pathway_name]);
export function compareCellChat(a:CellChatResult,b:CellChatResult):Row[]{
 if(a.species!==b.species||a.version!==b.version||a.remoteSha!==b.remoteSha||a.minCells!==b.minCells||a.seed!==b.seed||a.nboot!==b.nboot)throw Error("Incompatible species, engine version, provenance or settings");
 if(!a.remoteSha||!b.remoteSha)throw Error("Both results require an upstream commit receipt for comparison");
 if(a.inputSha256===b.inputSha256)throw Error("Identical input receipts cannot represent two independent conditions");
 if(JSON.stringify(Object.keys(a.groups).sort())!==JSON.stringify(Object.keys(b.groups).sort()))throw Error("Group labels must match exactly; no implicit group mapping");
 const index=(edges:Edge[])=>{const m=new Map<string,Edge>();for(const e of edges){const k=key(e);if(m.has(k))throw Error("Duplicate interaction key");m.set(k,e);}return m;};
 const x=index(a.edges),y=index(b.edges);
 return [...new Set([...x.keys(),...y.keys()])].sort().map(k=>{
 const l=x.get(k),r=y.get(k),e=l??r!;
 return {source:e.source,target:e.target,ligand:e.ligand,receptor:e.receptor,interaction:e.interaction_name,pathway:e.pathway_name,a:l?.prob??null,b:r?.prob??null,delta:l&&r?r.prob-l.prob:null,status:l&&r?"shared":l?"A only":"B only"};
 });
}
export function comparisonCsv(rows:Row[]){
 const cols=["source","target","ligand","receptor","interaction","pathway","a","b","delta","status"] as const;
 const quote=(v:string|number|null)=>v===null?"":typeof v==="number"?String(v):'"'+(/^[=+\-@\t\r]/.test(v)?"'":"")+v.replace(/"/g,'""')+'"';
 return [cols.join(","),...rows.map(r=>cols.map(c=>quote(r[c])).join(","))].join("\r\n");
}
export type ComparisonRow=Row;
