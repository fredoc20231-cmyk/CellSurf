import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const run = (...args: string[]) =>
  spawnSync(
    process.execPath,
    ["--import", "tsx", "scripts/validate-reference.ts", ...args],
    { encoding: "utf8", cwd: process.cwd() },
  );
describe("reference quality commands", () => {
  it("passes validated bundled-content integrity without claiming source authenticity", () => {
    const result = run();
    expect(result.status).toBe(0);
    const output = JSON.parse(result.stdout);
    expect(output.contentIntegrity).toBe("passed");
    expect(output.upstreamAuthenticated).toBe(false);
    expect(output.scientificReleaseReady).toBe(false);
    expect(output.canonicalSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(output.scientificReleaseBlockers.length).toBeGreaterThan(0);
  });
  it("fails an explicitly requested scientific-release gate until provenance is resolved", () => {
    const result = run("--scientific");
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("Scientific-release gate failed");
    expect(JSON.parse(result.stdout).scientificReleaseReady).toBe(false);
  });
});
