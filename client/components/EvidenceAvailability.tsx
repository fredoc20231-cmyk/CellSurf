import { useId } from "react";

type Measurement = { tpm?: number | null };

type EvidenceAvailabilityProps = {
  measurements: readonly Measurement[];
  variant?: "compact" | "matrix";
};

const unmeasuredEvidence = [
  {
    label: "Plasma-membrane localization",
    explanation:
      "No curated protein localization or isoform-specific topology is included. RNA abundance does not locate the protein.",
  },
  {
    label: "Extracellular accessibility",
    explanation:
      "No intact-cell surface detection or epitope-accessibility assays are included. Localization alone would not establish accessibility.",
  },
  {
    label: "Reagent validation",
    explanation:
      "No antibody clone, specificity, fixation compatibility, or panel-validation evidence is included.",
  },
  {
    label: "Clinical suitability",
    explanation:
      "No clinical safety, efficacy, or therapeutic actionability evidence is included. Normal-tissue RNA is not a safety assessment.",
  },
];

/** Availability describes the bundled evidence, never source authenticity or claim strength. */
export function EvidenceAvailability({
  measurements,
  variant = "matrix",
}: EvidenceAvailabilityProps) {
  const id = useId();
  const measured = measurements.filter(
    (item) => typeof item.tpm === "number" && Number.isFinite(item.tpm),
  ).length;
  const total = measurements.length;
  const rnaStatus =
    measured === 0
      ? "Not measured in this release"
      : measured < total
        ? "Partially measured"
        : "Available in this release";
  const rows = [
    {
      label: "RNA expression",
      status: rnaStatus,
      available: measured > 0,
      explanation: `${measured.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} category measurements are present. Bundled GTEx v8 category-level median TPM; bulk RNA is not cell-type-specific or protein evidence.`,
    },
    ...unmeasuredEvidence.map((item) => ({
      ...item,
      status: "Not measured in this release",
      available: false,
    })),
  ];

  if (variant === "compact") {
    return (
      <section className="evidence-scope" aria-labelledby={`${id}-title`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id={`${id}-title`} className="text-sm font-semibold">
            Evidence scope in this release
          </h2>
          <p className="text-xs text-muted-foreground">
            Availability is not verification.
          </p>
        </div>
        <dl className="evidence-scope-grid">
          {rows.map((row) => (
            <div
              key={row.label}
              className={
                row.available ? "scope-item scope-item-available" : "scope-item"
              }
            >
              <dt className="text-sm font-semibold">{row.label}</dt>
              <dd className="mt-1 text-xs text-muted-foreground">
                {row.status}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }

  return (
    <div>
      <div
        className="table-scroll rounded border"
        role="region"
        aria-label="Evidence availability table"
        aria-describedby={`${id}-boundary`}
        tabIndex={0}
      >
        <table className="scientific-table evidence-matrix">
          <caption className="sr-only">
            Evidence availability and interpretation boundaries for the bundled
            RNA reference
          </caption>
          <thead>
            <tr>
              <th scope="col">Evidence domain</th>
              <th scope="col">Release availability</th>
              <th scope="col">Interpretation boundary</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="!bg-white !text-sm !text-foreground">
                  {row.label}
                </th>
                <td>
                  <span
                    className={
                      row.available ? "evidence-label" : "uncertain-label"
                    }
                  >
                    {row.status}
                  </span>
                </td>
                <td className="text-muted-foreground">{row.explanation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p id={`${id}-boundary`} className="mt-4 text-sm text-muted-foreground">
        Not measured is not a negative finding. Availability does not establish
        upstream authenticity, surface-marker validation, or clinical readiness.
        Missing RNA values remain missing; measured zero is an observation.
      </p>
    </div>
  );
}
