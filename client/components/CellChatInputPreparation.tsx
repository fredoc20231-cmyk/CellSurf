import { useState, useRef } from "react";
import { prepareCellChatTsv } from "@shared/cellchat-input";
export function CellChatInputPreparation({
  onPrepared,
  disabled,
}: {
  onPrepared: (value: unknown) => void;
  disabled: boolean;
}) {
  const [matrix, setMatrix] = useState<File | null>(null),
    [metadata, setMetadata] = useState<File | null>(null),
    [species, setSpecies] = useState<"human" | "mouse">("human"),
    [minCells, setMinCells] = useState(10),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const revision = useRef(0);
  async function prepare() {
    if (!matrix || !metadata || busy) return;
    const n = ++revision.current;
    setBusy(true);
    setStatus("");
    onPrepared(null);
    try {
      if (matrix.size > 24 * 1024 * 1024 || metadata.size > 2 * 1024 * 1024)
        throw Error("File exceeds supported size");
      const [x, m] = await Promise.all([matrix.text(), metadata.text()]);
      const result = prepareCellChatTsv(x, m, species, minCells);
      if (n === revision.current) {
        onPrepared(result);
        setStatus(
          "Prepared " +
            result.genes.length +
            " genes × " +
            result.cells.length +
            " cells; metadata aligned by ID. Normalization is user declared.",
        );
      }
    } catch (e) {
      if (n === revision.current)
        setStatus(e instanceof Error ? e.message : "Input rejected");
    } finally {
      setBusy(false);
    }
  }
  const blocked = disabled || busy;
  return (
    <fieldset disabled={blocked} className="rounded border p-4 space-y-3">
      <legend className="font-bold">
        Prepare normalized TSV files locally
      </legend>
      <p className="text-sm">
        Expression: tab-delimited header gene followed by cell IDs. Metadata:
        two columns cell and group. No files are transmitted during preparation.
        Do not use raw counts.
      </p>
      <label className="block">
        Expression TSV
        <input
          type="file"
          accept=".tsv,.txt"
          onChange={(e) => {
            setMatrix(e.target.files?.[0] ?? null);
            onPrepared(null);
            setStatus("");
          }}
        />
      </label>
      <label className="block">
        Metadata TSV
        <input
          type="file"
          accept=".tsv,.txt"
          onChange={(e) => {
            setMetadata(e.target.files?.[0] ?? null);
            onPrepared(null);
            setStatus("");
          }}
        />
      </label>
      <label className="block">
        Species{" "}
        <select
          value={species}
          onChange={(e) => {
            setSpecies(e.target.value as "human" | "mouse");
            onPrepared(null);
            setStatus("");
          }}
        >
          <option value="human">Human</option>
          <option value="mouse">Mouse</option>
        </select>
      </label>
      <label className="block">
        Minimum cells per group{" "}
        <input
          type="number"
          min={10}
          max={100}
          step={1}
          value={minCells}
          onChange={(e) => {
            setMinCells(Number(e.target.value));
            onPrepared(null);
            setStatus("");
          }}
        />
      </label>
      <button
        className="rounded bg-[#205493] px-4 py-2 text-white disabled:opacity-50"
        disabled={!matrix || !metadata || blocked}
        onClick={() => void prepare()}
      >
        {busy ? "Preparing…" : "Validate and prepare input"}
      </button>
      <p role="status" className="text-sm whitespace-pre-wrap">
        {status}
      </p>
    </fieldset>
  );
}
