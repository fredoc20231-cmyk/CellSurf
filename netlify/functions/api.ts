import type { IncomingMessage } from "node:http";
import { Socket } from "node:net";
import serverless from "serverless-http";
import { createServer } from "../../server";

/** Netlify can provide either the public URL or the internal rewritten URL. */
export function normalizeApiPath(path: string): string {
  const functionPrefix = "/.netlify/functions/api";
  if (path === functionPrefix) return "/api";
  if (path.startsWith(`${functionPrefix}/`)) {
    const suffix = path.slice(functionPrefix.length);
    // Also support rewrites that deliberately retain the /api prefix.
    return suffix === "/api" || suffix.startsWith("/api/")
      ? suffix
      : `/api${suffix}`;
  }
  return path;
}

export const handler = serverless(createServer({ cellChat: false }), {
  request: (request: IncomingMessage) => {
    // serverless-http 3's plain-object, unreadable socket makes Express 5's
    // body-parser skip validation. A real, UNCONNECTED socket supplies the Node
    // stream lifecycle needed for parsing, limit failures and request cleanup.
    const socket = new Socket();
    Object.defineProperties(socket, {
      remoteAddress: { value: request.socket.remoteAddress },
      encrypted: { value: true },
    });
    socket.on("error", () => {});
    request.socket = socket;
    request.complete = false;
    request.once("end", () => {
      request.complete = true;
      socket.destroy();
    });
    request.once("close", () => socket.destroy());

    // Rewrite only the pathname; keep query values and percent-encoding intact.
    const url = request.url ?? "/";
    const queryIndex = url.indexOf("?");
    const pathname = queryIndex < 0 ? url : url.slice(0, queryIndex);
    const query = queryIndex < 0 ? "" : url.slice(queryIndex);
    request.url = normalizeApiPath(pathname) + query;
  },
});
