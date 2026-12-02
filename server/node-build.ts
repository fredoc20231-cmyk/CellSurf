import path from "node:path";
import { fileURLToPath } from "node:url";
import { createProductionServer } from "./production";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const app = createProductionServer(path.join(dirname, "../spa"));
const port = Number(process.env.PORT ?? "3000");
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error("PORT must be an integer between 0 and 65535");
}

const server = app.listen(port, () => {
  console.log(`CellSurf server listening on port ${port}`);
});
server.requestTimeout = 30_000;
server.headersTimeout = 15_000;
server.keepAliveTimeout = 5_000;
server.on("error", (error: NodeJS.ErrnoException) => {
  console.error("[Server] Could not start HTTP listener", { code: error.code });
  process.exitCode = 1;
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  console.log("[Server] Draining HTTP connections");
  const deadline = setTimeout(() => {
    server.closeAllConnections();
    process.exit(1);
  }, 30_000);
  deadline.unref();
  server.close(() => {
    clearTimeout(deadline);
    process.exitCode = 0;
  });
  server.closeIdleConnections();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
