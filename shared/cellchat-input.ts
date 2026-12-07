import {cellChatInput} from "./cellchat";
export function prepareCellChatTsv(expression:string,metadata:string,species:"human"|"mouse",minCells:number){
 const rows=(s:string)=>s.replace(/^\uFEFF/,"").trimEnd().split(/\r?\n/).map(l=>l.split("\t"));
 const [header,...data]=rows(expression),[mh,...md]=rows(metadata);
 if(header[0]!=="gene"||mh.length!==2||mh[0]!=="cell"||mh[1]!=="group")throw Error("Required headers: gene followed by cell IDs; metadata: cell and group");
 const cells=header.slice(1);
 if(cells.length>10000||data.length>20000||cells.length*data.length>2000000)throw Error("Matrix exceeds supported dimensions");
 const mapping=new Map<string,string>();
 for(const row of md){if(row.length!==2||!row[0]||!row[1]||mapping.has(row[0]))throw Error("Invalid or duplicate metadata cell");mapping.set(row[0],row[1]);}
 if(mapping.size!==cells.length||cells.some(c=>!mapping.has(c)))throw Error("Metadata cells must exactly match expression columns");
 const genes:string[]=[],matrix:number[][]=[];
 for(const row of data){if(row.length!==header.length)throw Error("Ragged expression matrix");
 genes.push(row[0]);matrix.push(row.slice(1).map(v=>{if(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v))throw Error("Expression must contain finite nonnegative numbers; missing values are not zero");return Number(v);}));}
 return cellChatInput.parse({species,minCells,genes,cells,groups:cells.map(c=>mapping.get(c)!),expression:matrix});
}
