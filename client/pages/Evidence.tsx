import { Link } from "react-router-dom";
import { Info } from "lucide-react";
import { Layout } from "@/components/Layout";
import { CohortWorkspace } from "@/components/evidence/CohortWorkspace";
import { ReferenceEvidence } from "@/components/evidence/ReferenceEvidence";

export default function Evidence({
  title = "Evidence workspace",
}: { title?: string } = {}) {
  return (
    <Layout>
      <div className="w-full min-w-0 space-y-6">
        <header className="space-y-3 border-b pb-5">
          <p className="eyebrow text-primary">CellSurf / Research tools</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-muted-foreground">
            Inspect bundled normal-tissue RNA profiles and compare your own
            de-identified, patient-level TPM observations. Descriptive evidence,
            transparent settings, and explicit missing data—not a therapeutic
            recommendation.
          </p>
          <nav
            aria-label="Evidence workspace sections"
            className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium"
          >
            <a
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href="#reference"
            >
              Normal-tissue reference
            </a>
            <a
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href="#cohort-analysis"
            >
              Local cohort
            </a>
            <a
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href="#pareto"
            >
              Pareto comparison
            </a>
            <a
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              href="#pairs"
            >
              Joint detection
            </a>
            <Link
              className="text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              to="/docs"
            >
              Methods & limitations
            </Link>
          </nav>
        </header>
        <aside
          aria-label="Scientific interpretation limits"
          className="flex items-start gap-3 rounded-md border border-primary/20 bg-primary/5 px-4 py-3"
        >
          <Info
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          />
          <p className="text-sm leading-6">
            <strong>
              Research use only · RNA is not surface-protein evidence.
            </strong>{" "}
            These analyses do not establish protein exposure, tumor
            accessibility, toxicity, drug efficacy or clinical safety. The
            bundled reference is not independently authenticated. Historical
            simulated analyses and the unverified legacy ranking remain
            disabled.
          </p>
        </aside>
        <ReferenceEvidence />
        <CohortWorkspace />
      </div>
    </Layout>
  );
}
