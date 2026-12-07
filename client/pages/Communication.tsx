import { useEffect, useMemo, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { CommunicationNetwork } from "@/components/CommunicationNetwork";
import { CellChatInputPreparation } from "@/components/CellChatInputPreparation";
import {
  cellChatInput,
  cellChatResult,
  filterEdges,
  edgesCsv,
  type CellChatResult,
} from "@shared/cellchat";
const field = "w-full rounded border border-slate-300 bg-white p-2 text-sm";
const button =
  "rounded bg-[#205493] px-4 py-2 font-semibold text-white disabled:opacity-50";
const functions = [
  [
    "Condition comparison",
    "Compare two independently generated interaction results",
    "/communication/compare",
  ],
  [
    "CellChat inference",
    "Run upstream ligand–receptor communication inference",
    "run",
  ],
  [
    "Ligand and receptor search",
    "Search inferred ligand, receptor, interaction and pathway",
    "results",
  ],
  [
    "Sender / receiver network",
    "Aggregate inferred interaction counts across cell groups",
    "network",
  ],
  [
    "Pathway activity",
    "Explore CellChat pathway-level inferred probabilities",
    "pathways",
  ],
  [
    "Surface evidence",
    "Search CellSurf RNA evidence; RNA is not protein accessibility",
    "/database",
  ],
  [
    "Cohort analysis",
    "Analyze expression and detection in local cohorts",
    "/analysis",
  ],
  [
    "Surface Explorer",
    "Filter reference evidence and inspect limitations",
    "/surface-explorer",
  ],
  ["Visualization", "Explore measured reference expression", "/visualizations"],
  ["Compare", "Compare reference gene expression", "/compare"],
  [
    "Data & quality",
    "Review provenance and scientific limitations",
    "/release",
  ],
  ["Home", "Research dashboard and catalog scope", "/"],
  ["Evidence workspace", "Reference and local cohort analyses", "/evidence"],
  ["Documentation", "Methods and supported evidence", "/docs"],
  ["Help", "Navigation and supported operations", "/help"],
];
function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Communication() {
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [source, setSource] = useState(""),
    [target, setTarget] = useState(""),
    [pathway, setPathway] = useState(""),
    [result, setResult] = useState<CellChatResult | null>(null),
    [input, setInput] = useState<unknown>(null),
    [token, setToken] = useState(""),
    [consent, setConsent] = useState(false),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [page, setPage] = useState(0);
  const uploadRevision = useRef({ input: 0, result: 0 });
  const [configured, setConfigured] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/cellchat/status", { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error("Status unavailable");
        const x = await r.json();
        if (typeof x.configured !== "boolean") throw Error("Invalid status");
        setConfigured(x.configured);
      })
      .catch(() => {
        if (!controller.signal.aborted) setConfigured(false);
      });
    return () => controller.abort();
  }, []);
  const rows = useMemo(
    () => (result ? filterEdges(result, query, source, target, pathway) : []),
    [result, query, source, target, pathway],
  );
  const groups = result ? Object.keys(result.groups).sort() : [];
  const matrix = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of rows) {
      const k = JSON.stringify([e.source, e.target]);
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [rows]);
  const paths = useMemo(
    () =>
      result
        ? [...new Set(result.edges.map((x) => x.pathway_name))].sort()
        : [],
    [result],
  );
  const clear = () => {
    setQuery("");
    setSource("");
    setTarget("");
    setPathway("");
    setPage(0);
  };
  async function load(file: File | undefined, kind: "input" | "result") {
    const revision = ++uploadRevision.current[kind];
    if (!file) return;
    setStatus("");
    if (kind === "input") {
      setInput(null);
      setConsent(false);
    } else setResult(null);
    try {
      if (file.size > 32 * 1024 * 1024) throw Error("File exceeds 32 MB");
      const data = JSON.parse(await file.text());
      if (revision !== uploadRevision.current[kind]) return;
      if (kind === "input") {
        setInput(cellChatInput.parse(data));
        setStatus(
          "Input syntax and dimensions validated; normalization remains user-declared.",
        );
      } else {
        setResult(cellChatResult.parse(data));
        clear();
        setStatus(
          "Imported result schema validated; origin and biological validity are not independently authenticated.",
        );
      }
    } catch {
      if (revision !== uploadRevision.current[kind]) return;
      setStatus(
        "File rejected: invalid JSON, schema or size. No result substituted.",
      );
    }
  }
  async function run() {
    if (!input || !consent || !token || busy || configured !== true) return;
    setBusy(true);
    setResult(null);
    setStatus("Running upstream CellChat; may take up to five minutes.");
    try {
      const response = await fetch("/api/cellchat/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(
          typeof data.error === "string" ? data.error : "Runner failed",
        );
      setResult(cellChatResult.parse(data));
      clear();
      setStatus("CellChat returned a validated result envelope.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Execution failed");
    } finally {
      setBusy(false);
      setToken("");
    }
  }
  return (
    <Layout>
      <div className="space-y-6">
        <header className="rounded-lg bg-[#112e51] p-6 text-white">
          <p className="text-xs uppercase tracking-widest text-slate-300">
            Research workspace / CellChat + CellSurf
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Cell communication and surface evidence
          </h1>
          <p className="mt-2 max-w-3xl">
            Infer communication from normalized single-cell RNA, inspect
            ligand–receptor and pathway results, and investigate independent
            surface-marker evidence. Inference is not observed physical binding
            or clinical validation.
          </p>
        </header>
        <section className="rounded border p-4">
          <h2 className="text-xl font-bold">Function catalogue</h2>
          <label className="block mt-2">
            Search all available workspaces
            <input
              className={field}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. ligand, pathway, cohort"
            />
          </label>
          <div className="grid gap-2 mt-3 md:grid-cols-2">
            {functions
              .filter((f) =>
                f.join(" ").toLowerCase().includes(search.toLowerCase()),
              )
              .map(([title, desc, href]) => (
                <div key={title} className="rounded border p-3">
                  {href.startsWith("/") ? (
                    <Link
                      className="font-semibold text-primary underline"
                      to={href}
                    >
                      {title}
                    </Link>
                  ) : (
                    <a
                      className="font-semibold text-primary underline"
                      href={"#" + href}
                    >
                      {title}
                    </a>
                  )}
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
          </div>
        </section>
        <section id="run" className="rounded border p-4 space-y-3">
          <h2 className="text-xl font-bold">Run CellChat or import results</h2>
          <p>
            Use the upstream R runner with normalized gene-by-cell expression
            and corresponding group labels. Raw counts, spatial coordinates and
            unidentified normalization are not supported as validated inputs. Do
            not submit identifiable data.
          </p>
          <a
            className="text-primary underline"
            href="https://github.com/fredoc20231-cmyk/CellSurf/blob/main/integrations/cellchat/README.md"
            target="_blank"
            rel="noreferrer"
          >
            Input schema, installation and local execution instructions
          </a>
          <CellChatInputPreparation
            disabled={busy}
            onPrepared={(value) => {
              ++uploadRevision.current.input;
              setInput(value);
              setConsent(false);
            }}
          />
          <label className="block">
            Normalized expression JSON
            <input
              type="file"
              accept=".json"
              disabled={busy}
              onChange={(e) => void load(e.target.files?.[0], "input")}
            />
          </label>
          <p role="status" className="text-sm font-medium">
            {configured === null
              ? "Checking runner configuration…"
              : configured
                ? "Runner configured; native runtime not verified until execution."
                : "Server runner unavailable; local R execution and result import remain available."}
          </p>
          <label className="block">
            Configured runner token
            <input
              type="password"
              autoComplete="off"
              className={field}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              disabled={busy}
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              disabled={busy}
            />
            I authorize sending this de-identified expression matrix to the
            configured server.
          </label>
          <button
            className={button}
            disabled={
              !input || !consent || !token || busy || configured !== true
            }
            onClick={() => void run()}
          >
            {busy ? "Running…" : "Execute CellChat"}
          </button>
          <button
            className="ml-2 underline text-primary disabled:opacity-50"
            disabled={busy || !input}
            onClick={() =>
              download(
                "cellchat-input.json",
                JSON.stringify(input),
                "application/json",
              )
            }
          >
            Download validated input for local R
          </button>
          <label className="block">
            Import upstream result JSON (browser only)
            <input
              type="file"
              accept=".json"
              disabled={busy}
              onChange={(e) => void load(e.target.files?.[0], "result")}
            />
          </label>
          <p role="status" className="text-sm">
            {status}
          </p>
        </section>
        {result ? (
          <>
            <section id="results" className="rounded border p-4 space-y-3">
              <h2 className="text-xl font-bold">Ligand–receptor results</h2>
              <p>
                CellChat {result.version} · {result.species} · {result.cells}{" "}
                cells · {result.genes} genes · {result.edges.length} reported
                interactions · seed {result.seed} · {result.nboot} permutations
              </p>
              <p className="break-all text-xs">
                Input SHA-256: {result.inputSha256}
              </p>
              <p className="text-sm">
                {result.normalization}. Nominal p-values; not independent
                donor-level inference or adjusted FDR.
              </p>
              <div className="grid gap-2 md:grid-cols-4">
                <label>
                  Search
                  <input
                    className={field}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                    }}
                  />
                </label>
                {[
                  [source, setSource, groups, "Sender"],
                  [target, setTarget, groups, "Receiver"],
                  [pathway, setPathway, paths, "Pathway"],
                ].map(([v, set, options, label]) => (
                  <label key={String(label)}>
                    {String(label)}
                    <select
                      className={field}
                      value={String(v)}
                      onChange={(e) => {
                        (set as (s: string) => void)(e.target.value);
                        setPage(0);
                      }}
                    >
                      <option value="">All</option>
                      {(options as string[]).map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  className={button}
                  onClick={() =>
                    download(
                      "cellchat-filtered.csv",
                      edgesCsv(rows),
                      "text/csv",
                    )
                  }
                >
                  Export {rows.length} filtered rows
                </button>
                <button
                  className={button}
                  onClick={() =>
                    download(
                      "cellchat-result.json",
                      JSON.stringify(result),
                      "application/json",
                    )
                  }
                >
                  Export complete result
                </button>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      {[
                        "Sender",
                        "Receiver",
                        "Ligand",
                        "Receptor",
                        "Pathway",
                        "Probability",
                        "p-value",
                        "RNA evidence",
                      ].map((x) => (
                        <th className="p-2 text-left" key={x}>
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(page * 50, page * 50 + 50).map((e, i) => (
                      <tr className="border-t" key={i}>
                        {[
                          e.source,
                          e.target,
                          e.ligand,
                          e.receptor,
                          e.pathway_name,
                          e.prob,
                          e.pval,
                        ].map((v, j) => (
                          <td className="p-2" key={j}>
                            {v}
                          </td>
                        ))}
                        <td>
                          {result.species === "human" ? (
                            <Link
                              className="text-primary underline"
                              to={
                                "/database?q=" + encodeURIComponent(e.receptor)
                              }
                            >
                              Look up receptor RNA
                            </Link>
                          ) : (
                            "Human catalogue not applicable"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                {rows.length ? page * 50 + 1 : 0}–
                {Math.min((page + 1) * 50, rows.length)} of {rows.length}
              </p>
              <button
                disabled={page === 0}
                className="mr-3 underline disabled:opacity-50"
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </button>
              <button
                disabled={(page + 1) * 50 >= rows.length}
                className="underline disabled:opacity-50"
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </section>
            <CommunicationNetwork edges={rows} groups={groups} />
            <section id="network" className="rounded border p-4">
              <h2 className="text-xl font-bold">
                Sender–receiver network matrix
              </h2>
              <p className="text-sm">
                Counts of filtered inferred interactions, not measured
                connectivity.
              </p>
              <div className="overflow-auto">
                <table className="text-sm">
                  <thead>
                    <tr>
                      <th>Sender / receiver</th>
                      {groups.map((g) => (
                        <th key={g} className="p-2">
                          {g}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((a) => (
                      <tr key={a}>
                        <th className="p-2 text-left">{a}</th>
                        {groups.map((b) => {
                          const n = matrix.get(JSON.stringify([a, b])) ?? 0;
                          return (
                            <td
                              key={b}
                              className="text-center p-2 border"
                              style={{
                                backgroundColor:
                                  "rgba(0,113,188," +
                                  (n
                                    ? Math.min(0.5, 0.08 + Math.log1p(n) / 15)
                                    : 0) +
                                  ")",
                              }}
                            >
                              {n}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section id="pathways" className="rounded border p-4">
              <h2 className="text-xl font-bold">Pathway-level results</h2>
              <p>
                {result.pathways.length} reported pathway edges. The mean
                constituent p-value is descriptive, not a pathway significance
                test. Full results are in the JSON export.
              </p>
              <div className="overflow-auto max-h-96">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      {[
                        "Sender",
                        "Receiver",
                        "Pathway",
                        "Aggregated probability",
                        "Mean constituent p-value (descriptive)",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.pathways
                      .filter(
                        (e) =>
                          (!source || e.source === source) &&
                          (!target || e.target === target) &&
                          (!pathway || e.pathway_name === pathway),
                      )
                      .slice(0, 200)
                      .map((e, i) => (
                        <tr key={i} className="border-t">
                          {[
                            e.source,
                            e.target,
                            e.pathway_name,
                            e.prob,
                            e.pval,
                          ].map((v, j) => (
                            <td className="p-2" key={j}>
                              {v}
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs">
                Preview limited to 200 matching rows; complete export is not
                truncated.
              </p>
            </section>
          </>
        ) : (
          <section id="results" className="rounded border p-4">
            <h2 className="font-bold">No analysis result loaded</h2>
            <p id="network">
              Network and pathway analysis require actual CellChat output.
            </p>
            <span id="pathways" />
          </section>
        )}
      </div>
    </Layout>
  );
}
