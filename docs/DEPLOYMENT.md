# Deploying CellSurf

CellSurf is a research interface over a bundled GTEx v8 bulk-RNA snapshot. This
runbook covers operating it safely. **Passing every check below makes the
service operable; it does not make the data scientifically validated.**
`pnpm validate:reference --scientific` still fails by design until the
provenance, licensing and surface-evidence gates in `SCIENTIFIC_RELEASE.md`
close. Do not describe a deployment as a validated surface-protein atlas.

## Pre-flight (CI runs the first four)

```sh
pnpm install --frozen-lockfile
pnpm typecheck && pnpm test
pnpm validate:reference      # content integrity (not --scientific)
pnpm build                   # client + server + build-time precompression
pnpm audit --audit-level=high
```

## Configuration

| Variable                                                 | When                                        | Notes                                                                                                                                                                                          |
| -------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                                   | optional                                    | Default 3000.                                                                                                                                                                                  |
| `TRUST_PROXY`                                            | **required behind any proxy / PaaS router** | Trusted hop count (e.g. `1`), `loopback`, or proxy IPs/CIDRs. Without it every client shares the proxy's IP and the contact limiter becomes one global bucket. `true` is rejected (spoofable). |
| `CELLSURF_CSP_MODE`                                      | rollout                                     | `report-only` first, then unset/`enforce`.                                                                                                                                                     |
| `RESEND_API_KEY`, `RESEND_FROM`, `CONTACT_SUPPORT_EMAIL` | only if contact form wanted                 | All three required; otherwise the form reports "unavailable". No default recipient exists.                                                                                                     |
| `CELLSURF_CELLCHAT_*`                                    | trusted private Node deployments only       | Never on a public instance or Netlify (the Netlify adapter refuses to mount the route). Needs R + pinned CellChat.                                                                             |

## Resources (measured)

Measured on a single shared core over loopback, Node 22, production-only
dependencies, 50 concurrent clients, browser-style `Accept-Encoding`. Treat as
order-of-magnitude, not a guarantee; re-measure on your hardware.

- Memory: ~75 MB idle, flat at ~130-150 MB under sustained heavy mixed load
  (6 rounds, no growth). A **256 MB limit is workable; 512 MB is comfortable.**
- Throughput per process: small API/shell routes ~1,100-1,600 req/s; the 118 KB
  catalog (`/api/evidence`, compressed per request) ~230-270 req/s; hashed
  static bundles (precompressed) ~280-790 req/s. One process is ample for a
  research tool; scale horizontally behind a load balancer if needed.
- Transfer: JS 348 KB -> 99 KB (brotli), CSS 95 KB -> 13 KB, catalog 118 KB -> 16 KB.
- Shutdown: exits ~2 s after SIGTERM, inside Docker's default 10 s grace.

Static assets are compressed once at build time (`build:precompress`) and served
with `Content-Encoding: br|gzip`; request-time compression applies only to small
dynamic API responses. Do not replace this with per-request compression of
bundles: it cut static throughput ~85% in testing.

## Container

The Dockerfile runs as non-root, installs only production dependencies and
declares a `HEALTHCHECK` against `GET /api/health`. Health is **liveness only**
(process responds); it says nothing about data validity.

## Rollout checklist

1. Deploy with `CELLSURF_CSP_MODE=report-only`. Browse **every** route
   (Home, Database, a record, Compare, Analysis incl. a cohort upload,
   Visualizations incl. export, Surface Explorer, Communication, Release, Docs)
   with the browser console open. Any "Content-Security-Policy" violation must
   be resolved before enforcing. This could not be exercised in a real browser
   in CI.
2. Remove `CELLSURF_CSP_MODE` (enforce) and repeat the click-through.
3. Confirm `GET /api/health` is 200 and `GET /api/reference-release` shows the
   expected release fingerprint.
4. Confirm HTTPS at the edge (HSTS is sent; browsers ignore it on plain HTTP).
5. If using the contact form, send one real message end to end.

## Known limitations

- No application access log or metrics endpoint: rely on the platform's request
  logs. The contact route deliberately logs no personal data.
- `/api/evidence` returns the whole 41-gene catalog and is filtered client-side.
  Fine at this size; a real database-backed search is needed to scale the data.
- Rate limiting is per instance and in memory; put a gateway limiter in front
  of any internet-facing deployment.
- Google Fonts are loaded from Google's servers (visitor IPs reach a third party)
  and are allowed by the CSP. Self-host the fonts to remove that dependency.
- Partial-header connections can linger until Node's connection check interval
  (tens of seconds); a fronting proxy normally absorbs this.

## Rollback

The image is stateless. Redeploy the previous tag. Hashed assets are immutable
and the HTML shell is `no-cache`, so clients pick up the rolled-back shell on
their next navigation.
