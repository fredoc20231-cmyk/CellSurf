export type Sample={patient:string;group:"tumor"|"normal";gene:string;tpm:number};
export type Cohort={study:string;release:string;processing:string;rows:Sample[]};
export function parseCohort(input:unknown):Cohort {
  if (!input || typeof input!=="object") throw Error("Expected cohort object");
  const x=input as Cohort;
  for(const v of [x.study,x.release,x.processing]) if(typeof v!=="string"||!v.trim()||v.length>500) throw Error("Study, release and processing are required");
  if(!Array.isArray(x.rows)||!x.rows.length||x.rows.length>50000) throw Error("Provide 1–50000 rows");
  const seen=new Set<string>(), groups=new Map<string,string>();
  for(const row of x.rows){
    if(!row||typeof row.patient!=="string"||!row.patient.trim()||row.patient.length>100||typeof row.gene!=="string"||!/^[A-Z0-9][A-Z0-9.-]{0,39}$/.test(row.gene)||!["tumor","normal"].includes(row.group)||typeof row.tpm!=="number"||!Number.isFinite(row.tpm)||row.tpm<0||row.tpm>1e6) throw Error("Invalid row; use canonical uppercase gene, patient, group and nonnegative TPM");
    const key=JSON.stringify([row.patient,row.gene]);
    if(seen.has(key)) throw Error("Duplicate patient-gene row; aggregate replicates first");
    seen.add(key);
    if(groups.has(row.patient)&&groups.get(row.patient)!==row.group) throw Error("Paired or mixed groups are not supported by this unpaired design");
    groups.set(row.patient,row.group);
  }
  return x;
}
export function quantile(a:number[],q:number):number|null {
  if(!a.length)return null;
  const s=[...a].sort((a,b)=>a-b),i=(s.length-1)*q,l=Math.floor(i);
  return s[l]+(s[Math.ceil(i)]-s[l])*(i-l);
}
export function wilson(k:number,n:number){
  if(!n)return null;
  const z=1.959963984540054,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return [Math.max(0,m-h),Math.min(1,m+h)];
}
export function analyzeCohort(input:unknown,threshold:number,pseudocount=1){
  const x=parseCohort(input);
  if(!Number.isFinite(threshold)||threshold<=0||!Number.isFinite(pseudocount)||pseudocount<=0) throw Error("Positive threshold and pseudocount required");
  const genes=new Map<string,{tumor:number[];normal:number[]}>();
  for(const row of x.rows){if(!genes.has(row.gene))genes.set(row.gene,{tumor:[],normal:[]});genes.get(row.gene)![row.group].push(row.tpm);}
  const results=Array.from(genes,([gene,g])=>{
    const t=quantile(g.tumor,.5),n=quantile(g.normal,.95),k=g.tumor.filter(v=>v>=threshold).length;
    return {gene,tumorN:g.tumor.length,normalN:g.normal.length,tumorMedian:t,normalQ95:n,prevalence:g.tumor.length?k/g.tumor.length:null,prevalenceCI:wilson(k,g.tumor.length),contrast:t!==null&&n!==null?Math.log2((t+pseudocount)/(n+pseudocount)):null};
  }).sort((a,b)=>a.gene.localeCompare(b.gene));
  return {study:x.study,release:x.release,processing:x.processing,threshold,pseudocount,results,limitations:"User-supplied data, provenance not independently verified. Descriptive contrast only, not differential expression or toxicity; TPM must be comparably processed. Missing observations excluded; prevalence denominator is observed patients per gene."};
}
