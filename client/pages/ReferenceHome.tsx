import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChartNoAxesColumn,
  Database,
  FlaskConical,
  Layers,
  Search,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { ReferenceNotice, ReferenceState } from "@/components/ReferenceState";
import { formatTissue, useReferenceCatalog } from "@/lib/reference";
import { catalogSearchPath, getPlatformMetrics } from "@/lib/platformMetrics";

const resources = [
  {
    title: "Database",
    href: "/database",
    icon: Database,
    description:
      "Search bundled genes, filter measured RNA, and inspect complete records.",
    action: "Browse gene records",
  },
  {
    title: "Analysis",
    href: "/analysis",
    icon: FlaskConical,
    description:
      "Explore reference summaries or analyze a de-identified cohort locally in your browser.",
    action: "Open analysis workspace",
  },
  {
    title: "Visualizations",
    href: "/visualizations",
    icon: ChartNoAxesColumn,
    description:
      "Examine measured gene-category RNA profiles with exact values and missingness in view.",
    action: "Explore RNA measurements",
  },
  {
    title: "Surface Explorer",
    href: "/surface-explorer",
    icon: Layers,
    description:
      "Filter RNA candidates and examine evidence gaps; RNA alone does not establish surface exposure.",
    action: "Inspect candidate evidence",
  },
];

export default function ReferenceHome() {
  const catalog = useReferenceCatalog();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const available =
    !catalog.isPending && !catalog.error && catalog.data !== undefined;
  const data = available
    ? catalog.data.filter((record) => record.status === "bundled_reference")
    : [];
  const metrics = available ? getPlatformMetrics(data) : null;
  const preferred = ["FOLR1", "EPCAM", "ERBB2"].filter((gene) =>
    data.some((record) => record.gene === gene),
  );
  const examples = preferred.length
    ? preferred
    : data.slice(0, 3).map((record) => record.gene);
  const categories = metrics?.categoryCoverage.slice(0, 8) ?? [];
  const count = (value: number) => value.toLocaleString("en-US");

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(catalogSearchPath(query));
  }

  return (
    <Layout>
      <section className="home-introduction" aria-labelledby="home-title">
        <div>
          <p className="eyebrow">CellSurf research reference</p>
          <h1
            id="home-title"
            className="mt-2 text-3xl font-bold tracking-tight md:text-4xl"
          >
            Gene evidence.
            <br />
            Biological context.
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Search a bundled human RNA reference, compare measured profiles, and
            keep the limits of surface-marker evidence in view.
          </p>
        </div>
        <div className="home-reference-context">
          <p className="font-semibold text-foreground">Reference context</p>
          <dl className="mt-2 space-y-1.5">
            <div>
              <dt>Organism</dt>
              <dd>Homo sapiens</dd>
            </div>
            <div>
              <dt>Declared source</dt>
              <dd>GTEx v8 snapshot</dd>
            </div>
            <div>
              <dt>Measurement</dt>
              <dd>Bulk RNA · median TPM</dd>
            </div>
          </dl>
          <Link
            to="/release"
            className="mt-3 inline-flex items-center gap-1 text-primary underline underline-offset-4"
          >
            Inspect data & quality{" "}
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <form
        onSubmit={search}
        role="search"
        aria-label="Home gene search"
        className="research-search mt-5"
      >
        <label htmlFor="home-gene-query" className="mb-2 block font-semibold">
          Find a gene record
        </label>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <div className="relative w-full min-w-0 flex-1">
            <Search
              className="absolute left-3 top-3 h-5 w-5 text-primary"
              aria-hidden="true"
            />
            <input
              id="home-gene-query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Gene symbol or comma-separated symbols"
              maxLength={100}
              aria-describedby="home-search-help"
              className="w-full rounded border py-2.5 pl-10 pr-3"
            />
          </div>
          <Button type="submit" className="h-11">
            Search records
          </Button>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <p id="home-search-help">
            Partial symbol matches; comma-separated terms are OR.
          </p>
          {examples.length > 0 && (
            <p className="flex flex-wrap items-center gap-2">
              Try:
              {examples.map((gene) => (
                <Link
                  key={gene}
                  to={catalogSearchPath(gene)}
                  className="font-mono text-primary underline underline-offset-4"
                >
                  {gene}
                </Link>
              ))}
            </p>
          )}
          <Link
            to="/help"
            className="text-primary underline underline-offset-4"
          >
            Search help
          </Link>
        </div>
      </form>

      <section className="mt-6" aria-labelledby="home-coverage-title">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="home-coverage-title" className="text-xl font-semibold">
            Loaded reference coverage
          </h2>
          <Link
            to="/release"
            className="text-sm text-primary underline underline-offset-4"
          >
            Provenance & release checks
          </Link>
        </div>
        <dl className="home-coverage-grid">
          <div className="home-coverage-stat">
            <dt>Bundled gene records</dt>
            <dd>{metrics ? count(metrics.geneCount) : "Unavailable"}</dd>
            <dd className="home-coverage-note">
              Available records in the loaded catalog
            </dd>
          </div>
          <div className="home-coverage-stat">
            <dt>Reference categories</dt>
            <dd>{metrics ? count(metrics.categoryCount) : "Unavailable"}</dd>
            <dd className="home-coverage-note">
              Distinct listed tissues and cultured categories
            </dd>
          </div>
          <div className="home-coverage-stat">
            <dt>Observed RNA values</dt>
            <dd>
              {metrics
                ? `${count(metrics.observedValueCount)} / ${count(metrics.valueSlotCount)}`
                : "Unavailable"}
            </dd>
            <dd className="home-coverage-note">
              {metrics
                ? `${count(metrics.missingValueCount)} missing listed gene-category values`
                : "No available measurement count"}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">
          Counts cover loaded bundled records and their listed category slots,
          not a complete surfaceome. A measured zero counts as observed; missing
          values are not zero.
        </p>
        <div className="mt-3">
          <ReferenceState
            loading={catalog.isPending}
            error={catalog.error}
            retry={() => void catalog.refetch()}
          />
          {!available && !catalog.isPending && !catalog.error && (
            <p role="status" className="panel">
              Catalog coverage unavailable: no catalog response loaded.
            </p>
          )}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="home-resources-title">
        <h2 id="home-resources-title" className="mb-3 text-xl font-semibold">
          Research resources
        </h2>
        <div className="home-resource-grid">
          {resources.map((resource) => (
            <article key={resource.href} className="home-resource">
              <div className="mb-2 flex items-center gap-2 text-primary">
                <resource.icon className="h-5 w-5" aria-hidden="true" />
                <h3 className="text-lg font-semibold">{resource.title}</h3>
              </div>
              <p className="flex-1 text-sm text-muted-foreground">
                {resource.description}
              </p>
              <Link
                to={resource.href}
                className="mt-4 flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                {resource.action}{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <div className="home-detail-grid mt-6">
        <section
          className="panel min-w-0"
          aria-labelledby="home-category-title"
        >
          <h2 id="home-category-title" className="text-lg font-semibold">
            Category coverage
          </h2>
          {metrics && categories.length > 0 ? (
            <>
              <p
                id="home-category-scope"
                className="mb-3 mt-1 text-xs text-muted-foreground"
              >
                Showing the first {categories.length} of {metrics.categoryCount}{" "}
                categories alphabetically. Each count is the number of listed
                gene-category values, not patients.
              </p>
              <div
                className="table-scroll"
                role="region"
                aria-label="Category coverage table"
                aria-describedby="home-category-scope"
                tabIndex={0}
              >
                <table className="scientific-table home-coverage-table">
                  <caption>
                    Observed RNA coverage in the loaded bundled catalog
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Reference category</th>
                      <th scope="col" className="numeric">
                        Observed values
                      </th>
                      <th scope="col" className="numeric">
                        Listed slots
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((category) => (
                      <tr key={category.category}>
                        <th scope="row">
                          <Link
                            to={`/database?tissue=${encodeURIComponent(category.category)}`}
                            className="text-primary hover:underline"
                          >
                            {formatTissue(category.category)}
                          </Link>
                        </th>
                        <td className="numeric">{count(category.observed)}</td>
                        <td className="numeric">{count(category.slots)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Link
                to="/database"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                Browse every category{" "}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              {metrics
                ? "No bundled categories in the loaded catalog."
                : "Category coverage unavailable until the catalog loads successfully."}
            </p>
          )}
        </section>
        <section className="panel" aria-labelledby="home-evidence-title">
          <p className="eyebrow">Interpretation first</p>
          <h2
            id="home-evidence-title"
            className="mb-3 mt-2 text-lg font-semibold"
          >
            RNA is one evidence layer
          </h2>
          <ReferenceNotice />
          <p className="mt-4 text-sm text-muted-foreground">
            Surface localization, extracellular accessibility, reagent
            validation, druggability, and clinical suitability are not
            established by this reference.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-primary">
            <Link to="/docs" className="underline underline-offset-4">
              Read methods & API
            </Link>
            <Link to="/compare" className="underline underline-offset-4">
              Compare records
            </Link>
            <Link to="/help" className="underline underline-offset-4">
              Help & privacy
            </Link>
          </div>
        </section>
      </div>
    </Layout>
  );
}
