# CellSurf development guidance

CellSurf uses React 18, TypeScript, Vite, React Router, React Query, Tailwind CSS 3, Radix UI, and Express 5. Prefer the repository-pinned pnpm toolchain and preserve the lockfile. Read `README.md` and `SCIENTIFIC_RELEASE.md` before changing scientific behavior.

## Scientific integrity

The supported reference is a bundled GTEx v8 bulk RNA snapshot, not a verified surface-protein atlas. Keep RNA expression, plasma-membrane localization, extracellular accessibility, reagent validation, and clinical suitability separate. Never manufacture biological values, substitute simulated data after upstream failures, or label an unverified candidate as validated.

Historical target, refresh, learning, and surface-explorer APIs remain quarantined. Do not import or register the old simulated services in the active API. Historical frontend files are retained for audit; they are not the supported page routes.

Preserve missing observations as missing, not zero. Local cohort uploads must stay in browser memory; aggregate exports must exclude raw patient rows and identifiers. Keep unpaired independent-patient assumptions and limitations visible. Changes to statistical calculations require regression tests and an explicit method explanation.

## Code organization

`client/App.tsx` defines lazy-loaded SPA routes. Supported catalog and record pages are `client/pages/Reference*.tsx`; local analysis is in `client/pages/Evidence.tsx` and `client/components/evidence/`. Reuse the shared shell, `client/global.css` tokens, and existing UI components. Use meaningful labels, semantic table headers, keyboard-operable controls, and responsive overflow handling.

`client/lib/reference.ts` validates public API shapes and exports complete reference records. `client/lib/catalog.ts` contains catalog search, sort, and URL-number helpers. Keep URL state reproducible and distinguish all-filtered, selected, and page-only export scope.

`shared/evidence.ts`, `shared/cohort.ts`, and `shared/prioritization.ts` own scientific calculations. `server/index.ts` exposes supported APIs, `server/production.ts` handles production SPA/static routing, and `netlify/functions/api.ts` adapts the same server to Netlify. Do not create endpoints unless a real contract or server-only behavior requires them.

## Runtime, security, and verification

The development server runs on port 3000 by default and respects `PORT`. Production runs `dist/server/node-build.mjs`. Keep `/api/health` a service-health response, not a scientific-validity or live-data assertion. Unknown API requests must return JSON 404, and missing static assets must not become executable HTML.

Keep secrets in environment configuration, not Git or client bundles. `.env` files are ignored except `.env.example`. Unconfigured contact delivery must remain unavailable, not report success. Preserve input bounds, request timeouts, no-PII logging, and explicit provider failure handling.

Run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm audit` after material changes. Keep lifecycle permissions and security overrides in `pnpm-workspace.yaml`. Tests cover scientific edge cases, local-analysis safety, API behavior, production routing, Netlify request parsing, and supported page rendering.

Update `public/manus-routes.json` when page routes change. New capabilities must be documented as implemented, disabled, or future—never presented as working solely because a button or page exists. Source-code checkpoints and publication are separate actions.

## Builder interface handoff

`docs/BUILDER_INTERFACE_BRIEF.md` specifies an original teal scientific interface inspired by NCBI's information clarity, not its branding. Preserve evidence boundaries and do not add fake counts, status badges, login controls, or confidence percentages.
