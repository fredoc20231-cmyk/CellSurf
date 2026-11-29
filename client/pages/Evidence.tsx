import { useState } from "react";
import { evidenceCatalog, profile, sensitivity } from "../../shared/evidence";
export default function Evidence() {
  const [gene,setGene]=useState("FOLR1");
  const [tau,setTau]=useState(0.9);
  const [tpm,setTpm]=useState(50);
  const p=profile(gene), s=sensitivity(tau,tpm);
  const download=()=>{
    const rows=["gene,tissue,median_TPM,status",...evidenceCatalog().flatMap(x=>x.tissues.map(t=>[x.gene,t.tissue,t.tpm??"",x.status].join(",")))];
    const url=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"}));
    const a=document.createElement("a"); a.href=url; a.download="cellsurf-gtex-v8.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return <main className="max-w-6xl mx-auto p-8 space-y-6">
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
    <button className="border rounded p-3" onClick={download}>Export complete reference matrix (CSV)</button>
  </main>;
}
