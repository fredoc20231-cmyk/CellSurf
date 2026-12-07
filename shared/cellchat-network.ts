import type {CellChatResult} from "./cellchat";
export function aggregateCommunication(edges:CellChatResult["edges"]){
 const pairs=new Map<string,{source:string;target:string;count:number;weight:number}>();
 for(const e of edges){const key=JSON.stringify([e.source,e.target]);const p=pairs.get(key)??{source:e.source,target:e.target,count:0,weight:0};p.count++;p.weight+=e.prob;pairs.set(key,p);}
 return [...pairs.values()].sort((a,b)=>b.weight-a.weight||a.source.localeCompare(b.source)||a.target.localeCompare(b.target));
}
