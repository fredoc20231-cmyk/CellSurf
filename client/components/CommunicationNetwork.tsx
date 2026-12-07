import { useMemo, useState, useId } from "react";
import type { CellChatResult } from "@shared/cellchat";
import { aggregateCommunication } from "@shared/cellchat-network";
export function CommunicationNetwork({
  edges,
  groups,
}: {
  edges: CellChatResult["edges"];
  groups: string[];
}) {
  const [mode, setMode] = useState<"count" | "weight">("count"),
    [limit, setLimit] = useState(30),
    [selected, setSelected] = useState("");
  const marker = useId().replace(/:/g, "");
  const pairs = useMemo(() => aggregateCommunication(edges), [edges]);
  const ordered = useMemo(
    () =>
      [...pairs].sort(
        (a, b) =>
          b[mode] - a[mode] ||
          a.source.localeCompare(b.source) ||
          a.target.localeCompare(b.target),
      ),
    [pairs, mode],
  );
  const shown = ordered.slice(0, limit),
    max = shown[0]?.[mode] || 1;
  const nodes = groups.map((name, i) => ({
    name,
    x: 310 + 230 * Math.cos((2 * Math.PI * i) / groups.length - Math.PI / 2),
    y: 280 + 230 * Math.sin((2 * Math.PI * i) / groups.length - Math.PI / 2),
  }));
  const map = new Map(nodes.map((n) => [n.name, n]));
  const id = (p: { source: string; target: string }) =>
    JSON.stringify([p.source, p.target]);
  const active = pairs.find((p) => id(p) === selected);
  function select(v: string) {
    setSelected(v);
  }
  return (
    <section className="rounded border p-4 space-y-3">
      <h2 className="text-xl font-bold">Directed communication network</h2>
      <p className="text-sm">
        Aggregates only currently filtered, reported interactions. Weight is the
        sum of inferred probabilities, not absolute signalling activity or
        binding affinity. An unreported edge does not mean absent communication.
      </p>
      <div className="flex flex-wrap gap-4">
        <label>
          Edge width{" "}
          <select
            className="border rounded p-2"
            value={mode}
            onChange={(e) => setMode(e.target.value as "count" | "weight")}
          >
            <option value="count">Interaction count</option>
            <option value="weight">Summed probability</option>
          </select>
        </label>
        <label>
          Displayed pairs{" "}
          <select
            className="border rounded p-2"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          >
            {[10, 30, 50, 100].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <p>
        {shown.length} of {pairs.length} directed pairs displayed; full matrix
        and export remain available.
      </p>
      {!shown.length ? (
        <p>No matching reported interactions.</p>
      ) : (
        <>
          <svg
            viewBox="0 0 620 560"
            className="w-full max-w-3xl mx-auto"
            role="img"
            aria-label="Directed communication network; use the pair selector for details"
          >
            <defs>
              <marker
                id={marker}
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
                orient="auto"
              >
                <path d="M0 0 L6 3 L0 6Z" fill="#48789b" />
              </marker>
            </defs>
            {shown.map((p) => {
              const a = map.get(p.source),
                b = map.get(p.target);
              if (!a || !b) return null;
              let d: string;
              if (a === b) {
                d =
                  "M" +
                  (a.x - 7) +
                  " " +
                  (a.y - 8) +
                  " C" +
                  (a.x - 35) +
                  " " +
                  (a.y - 55) +
                  " " +
                  (a.x + 35) +
                  " " +
                  (a.y - 55) +
                  " " +
                  (a.x + 7) +
                  " " +
                  (a.y - 8);
              } else {
                const dx = b.x - a.x,
                  dy = b.y - a.y,
                  len = Math.hypot(dx, dy);
                const ex = b.x - (dx * 13) / len,
                  ey = b.y - (dy * 13) / len;
                d =
                  "M" +
                  a.x +
                  " " +
                  a.y +
                  " Q" +
                  ((a.x + b.x) / 2 - dy * 0.14) +
                  " " +
                  ((a.y + b.y) / 2 + dx * 0.14) +
                  " " +
                  ex +
                  " " +
                  ey;
              }
              return (
                <path
                  key={id(p)}
                  d={d}
                  fill="none"
                  stroke={selected === id(p) ? "#b45309" : "#48789b"}
                  strokeWidth={1 + (6 * p[mode]) / max}
                  opacity={selected && selected !== id(p) ? 0.45 : 0.8}
                  markerEnd={"url(#" + marker + ")"}
                />
              );
            })}
            {nodes.map((n, i) => (
              <g key={n.name}>
                <circle cx={n.x} cy={n.y} r="9" fill="#205493" />
                <text
                  x={n.x}
                  y={n.y + 3}
                  fontSize="7"
                  fill="white"
                  textAnchor="middle"
                >
                  {i + 1}
                </text>
              </g>
            ))}
          </svg>
          <div className="grid gap-1 sm:grid-cols-3 text-sm">
            {nodes.map((n, i) => (
              <span key={n.name}>
                {i + 1}. {n.name}
              </span>
            ))}
          </div>
          <label className="block">
            Inspect directed pair{" "}
            <select
              className="border rounded p-2 w-full"
              value={selected}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Choose pair</option>
              {ordered.map((p) => (
                <option key={id(p)} value={id(p)}>
                  {p.source} → {p.target}
                </option>
              ))}
            </select>
          </label>
          {active && (
            <p className="rounded bg-slate-100 p-3">
              {active.source} → {active.target}: {active.count} reported
              interactions; summed probability {active.weight.toPrecision(6)}.
            </p>
          )}
        </>
      )}
    </section>
  );
}
