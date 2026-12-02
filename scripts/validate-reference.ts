import { referenceRelease } from "../server/reference-release";

const scientific = process.argv.includes("--scientific");
const output = {
  check: "cellsurf-reference-integrity",
  releaseId: referenceRelease.releaseId,
  canonicalSha256: referenceRelease.integrity.digest,
  fingerprintScope: referenceRelease.integrity.scope,
  coverage: referenceRelease.coverage,
  contentIntegrity: referenceRelease.integrity.status,
  upstreamAuthenticated: referenceRelease.source.upstreamAuthenticated,
  scientificReleaseReady: referenceRelease.scientificRelease.ready,
  checks: referenceRelease.checks,
  scientificReleaseBlockers: referenceRelease.scientificRelease.blockers,
};
console.log(JSON.stringify(output, null, 2));
if (scientific && !referenceRelease.scientificRelease.ready) {
  console.error(
    "Scientific-release gate failed: content integrity is not upstream authentication or surface-marker validation. Resolve the listed blockers before a validated scientific release.",
  );
  process.exitCode = 2;
}
