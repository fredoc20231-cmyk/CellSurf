import { useState, useMemo } from "react";
import { Layout } from "@/components/Layout";
import { prioritize, comparePair } from "../../shared/prioritization";
import { analyzeCohort } from "../../shared/cohort";
import { evidenceCatalog, profile, sensitivity } from "../../shared/evidence";
export default function Evidence() {
  const [gene,setGene]=useState("FOLR1");
  const [tau,setTau]=useState(0.9);
  const [tpm,setTpm]=useState(50);
  const [cohort,setCohort]=useState<ReturnType<typeof analyzeCohort>|null>(null);
  const [error,setError]=useState("");
  const [cutoff,setCutoff]=useState(10);
  const [raw,setRaw]=useState<unknown>(null);
  const [minN,setMinN]=useState(20);
  const [pairA,setPairA]=useState("");
  const [pairB,setPairB]=useState("");
  const frontier=useMemo(()=>{try{return cohort?prioritize(raw,cutoff,minN):null;}catch{return null;}},[raw,cutoff,minN,cohort]);
  const pair=useMemo(()=>{try{return cohort&&pairA&&pairB&&pairA!==pairB?comparePair(raw,pairA,pairB,cutoff,cutoff):null;}catch{return null;}},[raw,cutoff,pairA,pairB,cohort]);
  const run=(data:unknown,c:number)=>{try{setCohort(analyzeCohort(data,c));setError("");}catch(e){setCohort(null);setError(e instanceof Error?e.message:"Invalid input");}};
  const p=profile(gene), s=sensitivity(tau,tpm);
  const download=()=>{
    const rows=["gene,tissue,median_TPM,status",...evidenceCatalog().flatMap(x=>x.tissues.map(t=>[x.gene,t.tissue,t.tpm??"",x.status].join(",")))];
    const url=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"}));
    const a=document.createElement("a"); a.href=url; a.download="cellsurf-gtex-v8.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return <Layout><div className="max-w-6xl mx-auto p-8 space-y-6">
    <h1 className="text-3xl font-bold">CellSurf | Evidence workspace</h1>
    <p>Research use only. {p.limitations}</p>
    <p>Source: {p.source}</p>
    <p>Legacy catalogue and simulated analysis are disabled pending validation. The reference workspace below is the supported analysis.</p>
    <section className="border rounded p-4 space-y-3">
      <h2 className="text-xl font-semibold">Normal-tissue evidence</h2>
      <label>Gene <select className="border p-2" value={gene} onChange={e=>setGene(e.target.value)}>{evidenceCatalog().map(x=><option key={x.gene}>{x.gene}</option>)}</select></label>
      <p>Coverage: {p.all.n} categories; maximum: {p.all.max??"Unavailable"} TPM ({p.maximumCategory??"Unavailable"})</p>
      <p>Yanai τ: {p.all.tau?.toFixed(4)??"Unavailable"}; excluding cultured cells: {p.normal.tau?.toFixed(4)??"Unavailable"}</p>
      <table className="w-full text-sm"><thead><tr><th className="text-left">Category</th><th className="text-right">Median TPM</th></tr></thead><tbody>{p.tissues.map(t=><tr key={t.tissue} className="border-t"><td>{t.tissue}</td><td className="text-right">{t.tpm??"Unavailable"}</td></tr>)}</tbody></table>
    </section>
    <section className="border rounded p-4 space-y-3"><h2 className="text-xl font-semibold">Threshold sensitivity</h2>
      <label>Minimum τ: {tau} <input type="range" min="0" max="1" step="0.01" value={tau} onChange={e=>setTau(Number(e.target.value))}/></label>
      <label> Minimum maximum TPM: {tpm} <input type="range" min="0" max="1000" step="1" value={tpm} onChange={e=>setTpm(Number(e.target.value))}/></label>
      <p>{s.aboveBoth} of {s.eligible} eligible genes meet both thresholds ({s.total} genes total).</p><p>{s.interpretation}</p>
    </section>
    <section className="border rounded p-4 space-y-3">
      <h2 className="text-xl font-semibold">Patient-level cohort analysis</h2>
      <p>Local JSON upload; no transmission. Use de-identified patient codes and comparably processed TPM. Required format: study, release, processing, rows (patient, group, gene, tpm). Group is tumor or normal. One observation per patient and gene; unpaired design.</p>
      <input type="file" accept=".json,application/json" onChange={async e=>{const file=e.target.files?.[0];setRaw(null);setCohort(null);if(!file)return;try{if(file.size>10000000)throw Error("File exceeds 10 MB");const data:unknown=JSON.parse(await file.text());setRaw(data);run(data,cutoff);}catch(err){setError(err instanceof Error?err.message:"Invalid file");}}}/>
      <label> Exploratory TPM threshold <input type="number" min="0.01" step="0.01" value={cutoff} onChange={e=>{const c=Number(e.target.value);setCutoff(c);if(raw!==null)run(raw,c);}}/></label>
      {error&&<p role="alert">{error}</p>}
      {cohort&&<><p>{cohort.study} | {cohort.release} | {cohort.processing}</p><p>{cohort.limitations}</p>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{["Gene","Tumor n","Normal n","Tumor median","Normal Q95","Prevalence","95% Wilson CI","Log2 contrast"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{cohort.results.map(x=><tr key={x.gene} className="border-t">{[x.gene,x.tumorN,x.normalN,x.tumorMedian?.toFixed(2),x.normalQ95?.toFixed(2),x.prevalence?.toFixed(3),x.prevalenceCI?.map(v=>v.toFixed(3)).join("–"),x.contrast?.toFixed(3)].map((v,i)=><td key={i}>{v??"Unavailable"}</td>)}</tr>)}</tbody></table></div></>}
    </section>
    {cohort&&<section className="border rounded p-4 space-y-3">
      <h2 className="text-xl font-semibold">Exploratory Pareto comparison</h2>
      <label>Minimum patients per group <input type="number" min="2" step="1" value={minN} onChange={e=>setMinN(Number(e.target.value))}/></label>
      {frontier?<><p>{frontier.limitations}</p><p>{frontier.results.filter(x=>x.status==="pareto").length} non-dominated candidates; {frontier.results.filter(x=>x.status==="insufficient").length} insufficient.</p>
      <table className="w-full text-sm"><thead><tr><th>Gene</th><th>Lower prevalence bound</th><th>Normal Q95 TPM</th><th>Log2 contrast</th><th>Status</th></tr></thead><tbody>{frontier.results.map(x=><tr key={x.gene} className="border-t"><td>{x.gene}</td><td>{x.prevalenceCI?.[0].toFixed(3)??"Unavailable"}</td><td>{x.normalQ95?.toFixed(2)??"Unavailable"}</td><td>{x.contrast?.toFixed(3)??"Unavailable"}</td><td>{x.status}</td></tr>)}</tbody></table></>:<p>Enter a valid minimum sample count.</p>}
      <h2 className="text-xl font-semibold">Two-gene joint detection</h2>
      <p>Patient-level bulk RNA; not evidence of single-cell co-expression. Uses current TPM threshold for both genes.</p>
      {[{value:pairA,set:setPairA},{value:pairB,set:setPairB}].map((x,i)=><label key={i}>Gene {i+1} <select value={x.value} onChange={e=>x.set(e.target.value)}><option value="">Select</option>{cohort.results.map(g=><option key={g.gene}>{g.gene}</option>)}</select></label>)}
      {pair&&<><p>{pair.limitations}</p><table className="w-full text-sm"><thead><tr><th>Group</th><th>Complete n</th><th>Incomplete</th><th>AND fraction (95% CI)</th><th>OR fraction (95% CI)</th></tr></thead><tbody>{(["tumor","normal"] as const).map(g=><tr key={g}><td>{g}</td><td>{pair[g].n}</td><td>{pair[g].incomplete}</td>{(["and","or"] as const).map(k=><td key={k}>{pair[g][k].fraction?.toFixed(3)??"Unavailable"} {pair[g][k].ci?.map(v=>v.toFixed(3)).join("–")}</td>)}</tr>)}</tbody></table></>}
      <button className="border rounded p-2" onClick={()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({cohort,frontier,pair},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="cellsurf-analysis.json";a.click();URL.revokeObjectURL(url);}}>Export aggregate analysis JSON</button>
    </section>}
    <button className="border rounded p-3" onClick={download}>Export complete reference matrix (CSV)</button>
  </div></Layout>;
}
