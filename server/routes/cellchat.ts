import express from "express";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, writeFile, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash, timingSafeEqual } from "node:crypto";
import { cellChatInput, cellChatResult } from "../../shared/cellchat";
let busy = false;
const hash = (s: string) => createHash("sha256").update(s).digest();
const MAX_RUN_MS = 300_000;

/** Run-time ceiling in ms. CELLSURF_CELLCHAT_TIMEOUT_MS may only lower it. */
export function cellChatTimeoutMs(
  value = process.env.CELLSURF_CELLCHAT_TIMEOUT_MS,
) {
  const requested = Number(value);
  if (!value || !Number.isFinite(requested) || requested < 1) return MAX_RUN_MS;
  return Math.min(Math.floor(requested), MAX_RUN_MS);
}

/**
 * Kill the runner and everything it started. The child is spawned detached so
 * it leads its own process group; signalling the negative pid reaches R's
 * helper processes too, which child.kill() alone would orphan.
 */
export function killProcessTree(child: ChildProcess) {
  if (child.pid === undefined) return;
  try {
    if (process.platform === "win32") child.kill("SIGKILL");
    else process.kill(-child.pid, "SIGKILL");
  } catch {
    try {
      child.kill("SIGKILL");
    } catch {
      /* already exited */
    }
  }
}

export function createCellChatRouter() {
  const r = express.Router();
  const enabled = () =>
    process.env.CELLSURF_CELLCHAT_ENABLED === "1" &&
    !!process.env.CELLSURF_CELLCHAT_TOKEN &&
    process.env.CELLSURF_CELLCHAT_TOKEN.length >= 32;
  r.get("/status", (_req, res) =>
    res.json({
      configured: enabled(),
      engine: "CellChat",
      runtimeVerified: false,
    }),
  );
  r.post(
    "/run",
    (req, res, next) => {
      if (!enabled()) {
        res.status(503).json({
          error:
            "CellChat runner is not configured. Use local R execution and import results.",
        });
        return;
      }
      const token = req.get("Authorization") ?? "";
      if (
        !timingSafeEqual(
          hash(token),
          hash("Bearer " + process.env.CELLSURF_CELLCHAT_TOKEN),
        )
      ) {
        res.status(401).json({ error: "Runner authorization required" });
        return;
      }
      if (busy) {
        res
          .status(429)
          .json({ error: "A CellChat analysis is already running" });
        return;
      }
      next();
    },
    express.json({ limit: "24mb", strict: true, inflate: false }),
    async (req, res) => {
      if (busy) {
        res
          .status(429)
          .json({ error: "A CellChat analysis is already running" });
        return;
      }
      const validated = cellChatInput.safeParse(req.body);
      if (!validated.success) {
        res.status(400).json({
          error:
            "Invalid normalized expression input; check dimensions, identifiers and group sizes.",
        });
        return;
      }
      busy = true;
      let dir: string | undefined;
      try {
        dir = await mkdtemp(join(tmpdir(), "cellsurf-cellchat-"));
        const input = join(dir, "input.json"),
          output = join(dir, "output.json");
        const serialized = JSON.stringify(validated.data);
        await writeFile(input, serialized, { mode: 0o600 });
        await new Promise<void>((ok, fail) => {
          const child = spawn(
            "Rscript",
            [
              "--vanilla",
              resolve(
                process.env.CELLSURF_CELLCHAT_SCRIPT ??
                  "integrations/cellchat/run.R",
              ),
              input,
              output,
            ],
            {
              stdio: "ignore",
              detached: process.platform !== "win32",
              cwd: dir,
              env: {
                PATH: process.env.PATH ?? "",
                HOME: process.env.HOME ?? "",
                R_LIBS_USER: process.env.R_LIBS_USER ?? "",
                OMP_NUM_THREADS: "1",
                OPENBLAS_NUM_THREADS: "1",
              },
            },
          );
          let expired = false;
          const timer = setTimeout(() => {
            expired = true;
            killProcessTree(child);
          }, cellChatTimeoutMs());
          child.once("error", (e) => {
            clearTimeout(timer);
            fail(e);
          });
          child.once("close", (code) => {
            clearTimeout(timer);
            if (code === 0 && !expired) ok();
            else fail(new Error("CellChat execution failed or timed out"));
          });
        });
        if ((await stat(output)).size > 32 * 1024 * 1024)
          throw new Error("Result exceeds size limit");
        const data = cellChatResult.parse(
          JSON.parse(await readFile(output, "utf8")),
        );
        if (
          data.inputSha256 !== hash(serialized).toString("hex") ||
          data.species !== validated.data.species ||
          data.cells !== validated.data.cells.length ||
          data.genes !== validated.data.genes.length
        )
          throw new Error("Result provenance mismatch");
        res.json(data);
      } catch {
        res.status(503).json({
          error:
            "CellChat execution did not produce a validated result. Verify R, package installation, script path and input compatibility; no substitute result was generated.",
        });
      } finally {
        try {
          if (dir) await rm(dir, { recursive: true, force: true });
        } finally {
          busy = false;
        }
      }
    },
  );
  return r;
}
