import { randomBytes } from "node:crypto";
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MIN_BYTES, precompressDirectory } from "./precompress";

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "cellsurf-precompress-"));
  await mkdir(path.join(root, "assets"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

const exists = (file: string) =>
  stat(path.join(root, file)).then(
    () => true,
    () => false,
  );

describe("precompressDirectory", () => {
  it("writes .br and .gz that decompress to the exact original", async () => {
    const text = "export const x = 'cellsurf';\n".repeat(400);
    await writeFile(path.join(root, "assets", "app.js"), text);
    precompressDirectory(root);
    const br = await readFile(path.join(root, "assets", "app.js.br"));
    const gz = await readFile(path.join(root, "assets", "app.js.gz"));
    expect(brotliDecompressSync(br).toString()).toBe(text);
    expect(gunzipSync(gz).toString()).toBe(text);
    expect(br.length).toBeLessThan(text.length / 5);
  });

  it("skips tiny files, non-text types and already-compressed output", async () => {
    await writeFile(path.join(root, "tiny.js"), "x".repeat(MIN_BYTES - 1));
    await writeFile(path.join(root, "photo.png"), "p".repeat(5000));
    await writeFile(path.join(root, "font.woff2"), "f".repeat(5000));
    precompressDirectory(root);
    expect(await exists("tiny.js.br")).toBe(false);
    expect(await exists("photo.png.br")).toBe(false);
    expect(await exists("font.woff2.gz")).toBe(false);
  });

  it("does not write a variant that is not smaller than the original", async () => {
    await writeFile(path.join(root, "noise.js"), randomBytes(4096));
    const [result] = precompressDirectory(root);
    expect(result.brotli).toBeUndefined();
    expect(result.gzip).toBeUndefined();
    expect(await exists("noise.js.br")).toBe(false);
    expect(await exists("noise.js.gz")).toBe(false);
  });

  it("is idempotent and never compresses its own output", async () => {
    await writeFile(path.join(root, "a.css"), "a{color:red}".repeat(300));
    precompressDirectory(root);
    const again = precompressDirectory(root);
    expect(again.map((r) => r.file)).toEqual(["a.css"]);
    expect(await exists("a.css.br.br")).toBe(false);
    expect(await exists("a.css.gz.gz")).toBe(false);
  });
});
