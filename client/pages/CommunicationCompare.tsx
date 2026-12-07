import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { cellChatResult, type CellChatResult } from "@shared/cellchat";
import { compareCellChat, comparisonCsv } from "@shared/cellchat-comparison";
export default function CommunicationCompare() {
  const [a, setA] = useState<CellChatResult | null>(null),
    [b, setB] = useState<CellChatResult | null>(null),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [scope, setScope] = useState("all"),
    [page, setPage] = useState(0);
  const revisions = useRef({ a: 0, b: 0 });
  async function load(file: File | undefined, side: "a" | "b") {
    const n = ++revisions.current[side],
      set = side === "a" ? setA : setB;
    set(null);
    setError("");
    setPage(0);
    if (!file) return;
    try {
      if (file.size > 32 * 1024 * 1024) throw Error("File exceeds 32 MB");
      const value = cellChatResult.parse(JSON.parse(await file.text()));
      if (revisions.current[side] === n) set(value);
    } catch {
      if (revisions.current[side] === n)
        setError(
          "Condition " +
            side.toUpperCase() +
            " rejected: invalid result format or size.",
        );
    }
  }
  const outcome = useMemo(() => {
    if (!a || !b) return { rows: [], error: "" };
    try {
      return { rows: compareCellChat(a, b), error: "" };
    } catch (e) {
      return {
        rows: [],
        error: e instanceof Error ? e.message : "Comparison rejected",
      };
    }
  }, [a, b]);
  const filtered = useMemo(
    () =>
      outcome.rows.filter(
        (r) =>
          (scope === "all" || r.status === scope) &&
          [r.source, r.target, r.ligand, r.receptor, r.pathway, r.interaction]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [outcome, scope, query],
  );
  function exportCsv() {
    const url = URL.createObjectURL(
      new Blob([comparisonCsv(filtered)], { type: "text/csv" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "cellchat-condition-comparison.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <Layout>
      <div className="space-y-5">
        <header className="rounded-lg bg-[#112e51] p-6 text-white">
          <h1 className="text-3xl font-bold">
            Compare communication conditions
          </h1>
          <p className="mt-2">
            Compare two independently generated CellChat results. Descriptive
            comparison only: no donor-level differential test, causal inference
            or imputed zero.
          </p>
        </header>
        <Link to="/communication" className="text-primary underline">
          Back to CellChat workspace
        </Link>
        <section className="grid gap-4 md:grid-cols-2">
          {(["a", "b"] as const).map((side) => {
            const v = side === "a" ? a : b;
            return (
              <div key={side} className="rounded border p-4">
                <label className="font-semibold">
                  Condition {side.toUpperCase()} — result JSON
                  <input
                    type="file"
                    accept=".json"
                    className="block mt-3"
                    onChange={(e) => void load(e.target.files?.[0], side)}
                  />
                </label>
                {v && (
                  <div className="mt-3 text-sm">
                    <p>
                      {v.species} · CellChat {v.version} · {v.cells} cells ·{" "}
                      {v.edges.length} reported edges
                    </p>
                    <p className="break-all">Input SHA-256: {v.inputSha256}</p>
                    <p>
                      Group sizes:{" "}
                      {Object.entries(v.groups)
                        .map(([g, n]) => g + ": " + n)
                        .join(", ")}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </section>
        <p role="alert" className="text-red-700">
          {error || outcome.error}
        </p>
        {a && b && !outcome.error && (
          <section className="rounded border p-4 space-y-3">
            <h2 className="text-xl font-bold">Matched edge comparison</h2>
            <p>
              Shared: {outcome.rows.filter((r) => r.status === "shared").length}{" "}
              · A only:{" "}
              {outcome.rows.filter((r) => r.status === "A only").length} · B
              only: {outcome.rows.filter((r) => r.status === "B only").length}
            </p>
            <p className="text-sm">
              Unreported edges may be filtered or unestimated; blank is not
              zero. Differences are B minus A for shared edges only. Different
              group sizes, normalization and sampling can change estimates;
              matching software does not establish comparability.
            </p>
            <div className="flex flex-wrap gap-3">
              <label>
                Search{" "}
                <input
                  className="border rounded p-2"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                />
              </label>
              <label>
                Presence{" "}
                <select
                  className="border rounded p-2"
                  value={scope}
                  onChange={(e) => {
                    setScope(e.target.value);
                    setPage(0);
                  }}
                >
                  {["all", "shared", "A only", "B only"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <button className="text-primary underline" onClick={exportCsv}>
                Export {filtered.length} matching rows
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
                      "A probability",
                      "B probability",
                      "Change B−A",
                      "Presence",
                    ].map((x) => (
                      <th key={x} className="p-2 text-left">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(page * 50, page * 50 + 50).map((r, i) => (
                    <tr key={i} className="border-t">
                      {[
                        r.source,
                        r.target,
                        r.ligand,
                        r.receptor,
                        r.pathway,
                        r.a ?? "Not reported",
                        r.b ?? "Not reported",
                        r.delta ?? "Not estimable",
                        r.status,
                      ].map((x, j) => (
                        <td className="p-2" key={j}>
                          {x}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              {filtered.length ? page * 50 + 1 : 0}–
              {Math.min((page + 1) * 50, filtered.length)} of {filtered.length}
            </p>
            <button
              className="mr-4 underline disabled:opacity-50"
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </button>
            <button
              className="underline disabled:opacity-50"
              disabled={(page + 1) * 50 >= filtered.length}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </section>
        )}
      </div>
    </Layout>
  );
}
