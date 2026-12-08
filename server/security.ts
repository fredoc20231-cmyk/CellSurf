import type { RequestHandler } from "express";

/**
 * Content-Security-Policy for the built single-page app.
 *
 * Why each source exists (verified against the production bundle):
 * - script-src 'self': Vite emits only same-origin module scripts; there are no
 *   inline scripts and no eval/new Function in the client bundle.
 * - style-src 'unsafe-inline': React and Radix/recharts set inline style
 *   attributes. Scripts stay strict; only styles are relaxed.
 * - fonts.googleapis.com / fonts.gstatic.com: client/global.css imports Source
 *   Sans 3 and IBM Plex Mono from Google Fonts. Self-hosting them would let
 *   these two origins be removed (and would stop sending visitors' IPs to a
 *   third party), so this is called out as follow-up work.
 * - img-src data: blob: : chart/SVG export rasterization uses data: and blob:.
 * - connect-src 'self': the app only calls its own /api. Local cohort files are
 *   processed in the browser and must never be sent to another origin; this
 *   directive makes that a browser-enforced guarantee, not just a convention.
 * - frame-ancestors 'none', object-src 'none', base-uri/form-action 'self'.
 *
 * Do not use in Vite dev: HMR injects inline scripts. Dev uses createServer()
 * directly, so only the production server applies this policy.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** 180 days. No includeSubDomains/preload: those are irreversible-ish choices
 * that belong to the domain owner, not to application code. Browsers ignore
 * this header on plain HTTP, so it is safe behind a TLS-terminating proxy. */
export const STRICT_TRANSPORT_SECURITY = "max-age=15552000";

export const PERMISSIONS_POLICY =
  "camera=(), microphone=(), geolocation=(), payment=(), usb=()";

export type CspMode = "enforce" | "report-only";

/** CELLSURF_CSP_MODE=report-only lets operators trial the policy in a real
 * browser (violations appear in the console) before enforcing it. */
export function resolveCspMode(value: string | undefined): CspMode {
  if (value === undefined || value === "" || value === "enforce")
    return "enforce";
  if (value === "report-only") return "report-only";
  throw new Error('CELLSURF_CSP_MODE must be "enforce" or "report-only"');
}

export function securityHeaders(
  mode: CspMode = resolveCspMode(process.env.CELLSURF_CSP_MODE),
): RequestHandler {
  const cspHeader =
    mode === "report-only"
      ? "Content-Security-Policy-Report-Only"
      : "Content-Security-Policy";
  return (_req, res, next) => {
    res.set({
      [cspHeader]: CONTENT_SECURITY_POLICY,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": PERMISSIONS_POLICY,
      "Cross-Origin-Opener-Policy": "same-origin",
      "Strict-Transport-Security": STRICT_TRANSPORT_SECURITY,
    });
    next();
  };
}

/**
 * Parses TRUST_PROXY for Express's `trust proxy` setting.
 *
 * Unset (default) trusts no proxy: req.ip is the socket address. Behind a
 * reverse proxy or PaaS router, set an integer hop count (e.g. 1), "loopback",
 * or a comma-separated list of proxy IPs/CIDRs so per-client limits see real
 * client addresses instead of the proxy's.
 *
 * "true" is rejected on purpose: it trusts every X-Forwarded-For entry, so any
 * client can pick its own IP and defeat per-IP rate limiting.
 */
export function parseTrustProxy(
  value: string | undefined,
): number | string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (/^(true|yes|on)$/i.test(trimmed) || trimmed === "*") {
    throw new Error(
      "TRUST_PROXY=true trusts spoofable X-Forwarded-For values. Use a hop count (e.g. 1), 'loopback', or proxy IPs/CIDRs.",
    );
  }
  if (/^(false|no|off|0)$/i.test(trimmed)) return undefined;
  if (/^\d+$/.test(trimmed)) {
    const hops = Number(trimmed);
    if (!Number.isSafeInteger(hops) || hops > 10) {
      throw new Error("TRUST_PROXY hop count must be between 1 and 10");
    }
    return hops;
  }
  return trimmed;
}

/** Reject cross-origin writes, including simple form submissions. A TLS proxy
 * without configured trust may obscure the scheme; only browser same-origin
 * fetch metadata permits that mismatch, never a different host or port. */
export function isCrossOriginWrite(headers: {
  origin?: string;
  host?: string;
  protocol?: string;
  secFetchSite?: string;
}): boolean {
  const { origin, host, protocol, secFetchSite } = headers;
  if (secFetchSite === "cross-site" || secFetchSite === "same-site") return true;
  if (origin === undefined) return false;
  if (!host || origin === "null") return true;
  try {
    const parsed = new URL(origin);
    if (!["http:", "https:"].includes(parsed.protocol) ||
        parsed.username || parsed.password || parsed.pathname !== "/" ||
        parsed.search || parsed.hash ||
        parsed.host.toLowerCase() !== host.toLowerCase()) return true;
    return parsed.protocol !== protocol + ":" &&
      !(protocol === "http" && parsed.protocol === "https:" && secFetchSite === "same-origin");
  } catch {
    return true;
  }
}
