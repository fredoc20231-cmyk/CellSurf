import { SURFACE_PROTEINS } from "../server/routes/targets";
import { writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
async function audit(){
  const rows=[];
  for(const t of SURFACE_PROTEINS){
    const accession=t.proteinId;
    const url="https://rest.uniprot.org/uniprotkb/"+encodeURIComponent(accession)+".json";
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{Accept:"application/json"}});
      const release=response.headers.get("x-uniprot-release");
      if(!response.ok){rows.push({id:t.id,gene:t.gene,accession,url,release,status:response.status===404?"not_found":"upstream_error",http:response.status});continue;}
      const body=await response.text(), entry=JSON.parse(body);
      const primary=entry.primaryAccession??null,taxon=entry.organism?.taxonId??null;
      const symbols=(entry.genes??[]).flatMap((g:any)=>g.geneName?.value?[g.geneName.value]:[]);
      const locations=(entry.comments??[]).filter((c:any)=>c.commentType==="SUBCELLULAR LOCATION").flatMap((c:any)=>(c.subcellularLocations??[]).map((l:any)=>l.location?.value).filter(Boolean));
      const geneMatch=symbols.includes(t.gene.trim().split(/\s+/)[0]);
      rows.push({id:t.id,gene:t.gene,accession,url,release,primary,taxon,symbols,locations,reviewed:entry.entryType==="UniProtKB reviewed (Swiss-Prot)",status:!release?"release_missing":taxon!==9606?"nonhuman":primary!==accession?"accession_changed":!geneMatch?"gene_mismatch":"identity_match",sha256:digest(body)});
    }catch(e){rows.push({id:t.id,gene:t.gene,accession,url,status:"request_failed",error:e instanceof Error?e.message:String(e)});}
    await new Promise(resolve=>setTimeout(resolve,150));
  }
  const releases=[...new Set(rows.flatMap(r=>"release" in r&&r.release?[r.release]:[]))];
  await writeFile("accession-audit.json",JSON.stringify({retrievedAt:new Date().toISOString(),releases,scope:"Identity audit only; localization annotations are not proof of extracellular accessibility.",rows},null,2));
  console.log("Audited",rows.length,"entries; identity matches",rows.filter(r=>r.status==="identity_match").length);
  if(releases.length!==1||rows.some(r=>r.status!=="identity_match")) process.exitCode=1;
}
audit().catch(e=>{console.error(e);process.exitCode=1;});
