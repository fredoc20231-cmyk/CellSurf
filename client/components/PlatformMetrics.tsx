import { useReferenceCatalog } from "@/lib/reference";
import { getPlatformMetrics } from "@/lib/platformMetrics";

export function PlatformMetrics() {
  const catalog = useReferenceCatalog();
  const available =
    !catalog.isPending && !catalog.error && catalog.data !== undefined;
  const metrics = available ? getPlatformMetrics(catalog.data) : null;

  return (
    <>
      <section
        className="sidebar-metrics"
        aria-labelledby="loaded-catalog-metrics"
      >
        <h2 id="loaded-catalog-metrics" className="sidebar-heading">
          Loaded catalog scope
        </h2>
        <dl>
          <div className="sidebar-metric">
            <dt>Total Targets</dt>
            <dd aria-live="polite" className="sidebar-metric-value">
              {metrics
                ? metrics.geneCount.toLocaleString("en-US")
                : "Unavailable"}
            </dd>
          </div>
        </dl>
        <p className="sidebar-note">
          Available bundled gene records; not a complete surfaceome.
          {!available && (
            <span className="mt-1 block">
              {catalog.error
                ? "Catalog request failed."
                : catalog.isPending
                  ? "Catalog request pending."
                  : "No catalog response loaded."}
            </span>
          )}
        </p>
        <dl className="mt-4">
          <div className="sidebar-metric">
            <dt>Druggable</dt>
            <dd className="text-sm font-semibold">Not evaluated</dd>
          </div>
        </dl>
        <p className="sidebar-note">No supported druggability source.</p>
      </section>
      <section
        className="requested-figures"
        aria-labelledby="requested-figures-heading"
      >
        <h2 id="requested-figures-heading" className="font-semibold">
          Requested figures — unverified
        </h2>
        <p className="mt-1 font-semibold">not loaded catalog counts</p>
        <p className="mt-2">
          Total Targets <span className="tabular-nums">10,245</span>
          <br />
          Druggable <span className="tabular-nums">3,182</span>
        </p>
        <p className="mt-2">
          User-supplied figures; no supporting dataset loaded.
        </p>
      </section>
    </>
  );
}
