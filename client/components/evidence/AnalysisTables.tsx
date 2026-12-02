import type { analyzeCohort } from "@shared/cohort";
import type { comparePair, prioritize } from "@shared/prioritization";
import { formatInterval, formatNumber, TableFrame } from "./ScientificUI";

export function CohortTable({
  analysis,
}: {
  analysis: ReturnType<typeof analyzeCohort>;
}) {
  return (
    <TableFrame label="Per-gene cohort summaries; scroll horizontally if needed">
      <table className="scientific-table w-full min-w-[760px] text-sm">
        <caption className="sr-only">
          Observed independent patients per gene. Expression in TPM; prevalence
          and confidence limits are fractions from 0 to 1.
        </caption>
        <thead>
          <tr>
            <th scope="col">Gene</th>
            <th scope="col">Tumor n</th>
            <th scope="col">Normal n</th>
            <th scope="col">Tumor median (TPM)</th>
            <th scope="col">Normal Q95 (TPM)</th>
            <th scope="col">Tumor prevalence (0–1)</th>
            <th scope="col">95% Wilson interval</th>
            <th scope="col">Log2 contrast</th>
          </tr>
        </thead>
        <tbody>
          {analysis.results.map((row) => (
            <tr key={row.gene}>
              <th scope="row" className="font-medium">
                {row.gene}
              </th>
              <td className="tabular-nums">{row.tumorN}</td>
              <td className="tabular-nums">{row.normalN}</td>
              <td className="tabular-nums">{formatNumber(row.tumorMedian)}</td>
              <td className="tabular-nums">{formatNumber(row.normalQ95)}</td>
              <td className="tabular-nums">
                {formatNumber(row.prevalence, 3)}
              </td>
              <td className="whitespace-nowrap tabular-nums">
                {formatInterval(row.prevalenceCI)}
              </td>
              <td className="tabular-nums">{formatNumber(row.contrast, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}

const statusLabels: Record<string, string> = {
  pareto: "Non-dominated",
  dominated: "Dominated",
  insufficient: "Insufficient data",
};

export function ParetoTable({
  frontier,
}: {
  frontier: ReturnType<typeof prioritize>;
}) {
  return (
    <TableFrame label="Exploratory Pareto comparison; scroll horizontally if needed">
      <table className="scientific-table w-full min-w-[600px] text-sm">
        <caption className="sr-only">
          Pareto status is descriptive, not a therapeutic rank. Lower prevalence
          bound is a fraction from 0 to 1.
        </caption>
        <thead>
          <tr>
            <th scope="col">Gene</th>
            <th scope="col">Lower 95% prevalence bound (0–1)</th>
            <th scope="col">Normal Q95 (TPM)</th>
            <th scope="col">Log2 contrast</th>
            <th scope="col">Comparison status</th>
          </tr>
        </thead>
        <tbody>
          {frontier.results.map((row) => (
            <tr key={row.gene}>
              <th scope="row" className="font-medium">
                {row.gene}
              </th>
              <td className="tabular-nums">
                {formatNumber(row.prevalenceCI?.[0], 3)}
              </td>
              <td className="tabular-nums">{formatNumber(row.normalQ95)}</td>
              <td className="tabular-nums">{formatNumber(row.contrast, 3)}</td>
              <td>
                <span
                  className={`inline-block rounded border px-2 py-1 text-xs font-medium ${row.status === "pareto" ? "border-primary/20 bg-primary/5 text-primary" : "border-border bg-muted/40 text-muted-foreground"}`}
                >
                  {statusLabels[row.status] ?? row.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}

export function PairTable({ pair }: { pair: ReturnType<typeof comparePair> }) {
  return (
    <TableFrame label="Two-gene complete-patient joint detection; scroll horizontally if needed">
      <table className="scientific-table w-full min-w-[720px] text-sm">
        <caption className="sr-only">
          Joint detection of {pair.geneA} and {pair.geneB}. Fractions and Wilson
          intervals use complete pairs only; missing measurements are not
          negative.
        </caption>
        <thead>
          <tr>
            <th scope="col">Patient group</th>
            <th scope="col">Complete n</th>
            <th scope="col">Incomplete n</th>
            <th scope="col">AND count</th>
            <th scope="col">AND fraction (95% CI)</th>
            <th scope="col">OR count</th>
            <th scope="col">OR fraction (95% CI)</th>
          </tr>
        </thead>
        <tbody>
          {(["tumor", "normal"] as const).map((group) => (
            <tr key={group}>
              <th scope="row" className="font-medium">
                {group === "tumor" ? "Tumor" : "Normal"}
              </th>
              <td className="tabular-nums">{pair[group].n}</td>
              <td className="tabular-nums">{pair[group].incomplete}</td>
              <td className="tabular-nums">{pair[group].and.count}</td>
              <td className="tabular-nums">
                {formatNumber(pair[group].and.fraction, 3)}
                <span className="mt-0.5 block whitespace-nowrap text-xs text-muted-foreground">
                  {formatInterval(pair[group].and.ci)}
                </span>
              </td>
              <td className="tabular-nums">{pair[group].or.count}</td>
              <td className="tabular-nums">
                {formatNumber(pair[group].or.fraction, 3)}
                <span className="mt-0.5 block whitespace-nowrap text-xs text-muted-foreground">
                  {formatInterval(pair[group].or.ci)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableFrame>
  );
}
