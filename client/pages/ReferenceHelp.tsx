import { Link } from "react-router-dom";
import { Layout } from "@/components/Layout";

const questions = [
  [
    "What can I search?",
    "The current catalog searches bundled gene symbols. Partial matches are case-insensitive, and comma- or space-separated symbols are combined as OR. CD names, protein accessions, cell types, disease terms, and NCBI field syntax are not supported by this catalog.",
  ],
  [
    "What do the filters mean?",
    "Minimum TPM applies to the chosen category, or to the record's maximum when no category is chosen. Tissue specificity τ is a descriptive bulk RNA metric. Excluding cultured cells updates summary statistics; missing measurements remain missing.",
  ],
  [
    "Can I share my results?",
    "The URL retains catalog search, filters, sorting, page, selection, and comparison genes. It does not include private cohort uploads. CSV exports include all selected or all filtered records, not just the currently displayed page.",
  ],
  [
    "Is my cohort uploaded?",
    "No. The local JSON workspace processes your file in browser memory. Use de-identified independent patient codes and comparable TPM processing. Do not upload identifiable medical data. Reloading or leaving the workspace clears local input; aggregate exports omit raw patient rows.",
  ],
  [
    "Does a high τ identify a safe drug target?",
    "No. A descriptive RNA profile does not establish surface protein abundance, extracellular accessibility, tumor selectivity, antibody specificity, toxicity, or clinical utility. Those require separate evidence and validation.",
  ],
  [
    "What do Total Targets and Druggable mean?",
    "The available Total Targets count describes bundled gene records, not validated surface targets or the complete surfaceome. Druggable is not evaluated because this release has no supported druggability dataset. Requested figures of 10,245 total targets and 3,182 druggable are explicitly unverified and are not loaded database counts.",
  ],
  [
    "What can Visualizations and Surface Explorer do?",
    "Visualizations inspects actual category-level RNA measurements using labeled scales and exact tables. Surface Explorer filters RNA candidates and exposes evidence gaps, record links, comparisons, and complete exports. Neither infers protein localization, antibody performance, clinical safety, or druggability from RNA.",
  ],
  [
    "Why are some historical pages unavailable?",
    "Earlier simulated analysis and unverified catalog annotations remain quarantined. The supported reference, local cohort analysis, real expression display, and comparison workspaces remain available. This is intentional scientific integrity, not a data-loading failure.",
  ],
];

export default function ReferenceHelp() {
  return (
    <Layout>
      <p className="eyebrow mb-2">Using CellSurf</p>
      <h1 className="text-3xl font-bold tracking-tight">Help</h1>
      <p className="mt-2 text-muted-foreground">
        Search clearly. Interpret cautiously. A guide to the supported
        scientific workflows.
      </p>
      <section className="panel mt-6">
        <h2 className="text-xl font-semibold">Start with a gene record</h2>
        <p className="mt-3">
          Search a symbol such as{" "}
          <Link
            className="font-mono text-primary underline"
            to="/database?q=FOLR1"
          >
            FOLR1
          </Link>
          , inspect its full RNA measurement table, and add it to a comparison.
          To explore your own tumor/normal cohort, use the{" "}
          <Link className="text-primary underline" to="/analysis">
            Analysis workspace
          </Link>
          .
        </p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-primary">
          <Link to="/visualizations" className="underline">
            Open Visualizations
          </Link>
          <Link to="/surface-explorer" className="underline">
            Open Surface Explorer
          </Link>
          <Link to="/release" className="underline">
            Inspect data and quality
          </Link>
        </div>
      </section>
      <div className="mt-6 space-y-3">
        {questions.map(([question, answer]) => (
          <details className="panel" key={question}>
            <summary className="cursor-pointer font-semibold">
              {question}
            </summary>
            <p className="mt-3 max-w-4xl leading-relaxed text-muted-foreground">
              {answer}
            </p>
          </details>
        ))}
      </div>
      <section className="panel mt-6">
        <h2 className="text-xl font-semibold">
          Report a defect or request a feature
        </h2>
        <p className="mt-3">
          Use the repository issue tracker. Do not include patient records,
          credentials, or private institutional data.
        </p>
        <a
          className="mt-3 inline-block text-primary underline"
          href="https://github.com/fredoc20231-cmyk/CellSurf/issues"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open CellSurf issues
        </a>
        <p className="mt-3 text-sm text-muted-foreground">
          No login or saved-project interface is advertised until it has a
          working service. Contact forms must not report successful delivery
          when an email provider is unavailable.
        </p>
      </section>
    </Layout>
  );
}
