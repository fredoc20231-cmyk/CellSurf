import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Text formats worth compressing. Images/fonts are already compressed. */
export const COMPRESSIBLE_EXTENSIONS = new Set([
  ".js",
  ".css",
  ".html",
  ".svg",
  ".json",
  ".txt",
  ".xml",
  ".webmanifest",
]);
/** Below this, the encoding overhead and a second file are not worth it. */
export const MIN_BYTES = 1024;

export interface PrecompressResult {
  file: string;
  original: number;
  gzip?: number;
  brotli?: number;
}

function* walk(directory: string): Generator<string> {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

/**
 * Writes <file>.br and <file>.gz next to every compressible file, but only when
 * the result is actually smaller. Run once at build time so the server never
 * spends request-time CPU compressing static bundles. Idempotent.
 */
export function precompressDirectory(root: string): PrecompressResult[] {
  const results: PrecompressResult[] = [];
  for (const file of walk(root)) {
    if (/\.(br|gz)$/.test(file)) continue;
    if (!COMPRESSIBLE_EXTENSIONS.has(path.extname(file))) continue;
    if (statSync(file).size < MIN_BYTES) continue;
    const content = readFileSync(file);
    const result: PrecompressResult = {
      file: path.relative(root, file),
      original: content.length,
    };
    const brotli = brotliCompressSync(content, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
        [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
        [constants.BROTLI_PARAM_SIZE_HINT]: content.length,
      },
    });
    if (brotli.length < content.length) {
      writeFileSync(`${file}.br`, brotli);
      result.brotli = brotli.length;
    }
    const gzip = gzipSync(content, { level: 9 });
    if (gzip.length < content.length) {
      writeFileSync(`${file}.gz`, gzip);
      result.gzip = gzip.length;
    }
    results.push(result);
  }
  return results;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv[2] ?? "dist/spa");
  const results = precompressDirectory(root);
  for (const r of results) {
    console.log(
      `${r.file}: ${r.original} B -> br ${r.brotli ?? "-"} B, gzip ${r.gzip ?? "-"} B`,
    );
  }
  console.log(`Precompressed ${results.length} file(s) in ${root}`);
}
