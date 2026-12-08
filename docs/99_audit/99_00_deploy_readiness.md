# 99_00 — Deploy Readiness — 2026-07-10

## Scope

- Snapshot: `8535283` on `main`, with a pre-existing uncommitted change in `package-lock.json`
- Project: React 18 + TypeScript + Vite 5 static frontend; PDF.js + Three.js
- Auto-selected depth: standard (deployment/testing/ops checks added because deployment readiness is the audit goal)
- Risk score: 4 (user-supplied PDF upload + remote PDF/CDN HTTP dependencies)
- Verdict: deployment safeguards implemented and locally verified; production environment secrets, approval rules, and the first real deployment still require operator verification

## Summary

- P0: 0 | P1: 0 open (6 fixed) | P2: 0 open (2 fixed)
- Production build: passed
- Static preview HTTP smoke test: passed (`200`)
- Production dependency audit: passed (`0 vulnerabilities`)
- Lint gate: passed after configuration was added
- Automated tests: passed (resource limits and navigation boundaries)

## P0 — Must Fix

No verified P0 findings.

## P1 — Should Fix Before Production

| ID | Status | Title | File | Line | Evidence | Fix |
|---|---|---|---|---:|---|---|
| OPS-P1-1 | Fixed | Lint command is non-functional | `.eslintrc.cjs` | 1 | ESLint configuration added; `npm run lint` passes | Verified in working tree |
| TEST-P1-1 | Fixed | No automated regression tests | `src/config/pdfLimits.test.ts` | 1 | Vitest suites cover upload limits, page limits, and navigation boundaries | `npm test` passes |
| OPS-P1-2 | Fixed | CI deploys without lint/tests or post-deploy verification | `.github/workflows/deploy-frontend.yml` | 63 | Workflow now gates on lint/tests/build and checks `DEPLOY_URL` | Verified by workflow inspection; real environment run pending |
| OPS-P1-3 | Fixed | Destructive deployment has no rollback artifact | `.github/workflows/deploy-frontend.yml` | 83 | Current site is archived before rsync and restored if health check fails | Verified by workflow inspection; real environment run pending |
| PERF-P1-1 | Fixed | Unbounded PDF upload and eager full-document rendering can exhaust memory | `src/config/pdfLimits.ts` | 1 | 50 MB, 200-page, and 80M-pixel limits; Blob URLs are revoked and rendering yields in batches | Unit tests and build pass |
| SEC-P1-1 | Fixed | Documentation encourages browser-exposed AI secrets | `.env.example` | 6 | Client key variable removed; docs require server-side secrets | Repository scan found no `VITE_*KEY/SECRET` variables |

## P2 — Improve Soon

| ID | Status | Title | File | Line | Evidence | Fix |
|---|---|---|---|---:|---|---|
| REL-P2-1 | Fixed | PDF worker depends on a third-party CDN at runtime | `src/services/pdfService.ts` | 2 | Vite emits a local version-matched worker asset; HTTP smoke test returned 200 | Verified in production build |
| DOC-P2-1 | Fixed | Progress and deployment documentation is stale | `README.md` | 47 | Phase-one and CI/CD status reconciled; deployment prerequisites documented | Verified in working tree |

## Deployment Prerequisite Matrix

| Prerequisite | Status | Evidence |
|---|---|---|
| Reproducible dependency install | Pass | Lockfile includes Vitest and workflow uses `npm ci` |
| Type-check + production bundle | Pass | `npm run build` completed; output generated under `dist/` |
| Static serving smoke test | Pass | `vite preview` served `/` with HTTP 200 |
| Dependency security baseline | Pass | `npm audit --omit=dev --audit-level=high` found 0 vulnerabilities |
| Lint/static quality gate | Pass | `npm run lint` passes and runs before deploy |
| Automated tests | Pass | Vitest suites pass and run before deploy |
| CI/CD entry point | Pass locally | Quality gates, production environment, backup, health check, and rollback are configured; real server run pending |
| Runtime resilience | Pass for enforced bounds | Worker is local; file/page/pixel limits and Blob URL cleanup are implemented |
| Secrets handling | Pass for frontend | No client API key variable remains; docs require server-side secrets |
| Operations documentation | Partial | Health check and rollback are documented; Nginx headers/monitoring remain environment responsibilities |

## Verification Log

- `npm run build` — passed; Vite built 1,533 modules. Largest emitted chunk: Three.js 603.02 kB (162.13 kB gzip).
- `npm run lint` — passed.
- `npm test` — passed.
- `npm audit --omit=dev --audit-level=high` — passed, 0 vulnerabilities.
- Full dependency audit — passed after upgrading Vite/Vitest; 0 vulnerabilities across production and development dependencies.
- `npm run preview -- --host 127.0.0.1` + HTTP request — passed, `/` returned 200.
- Manual evidence checks confirmed all paths and line anchors above.
- Local HTTP checks returned 200 for both the app and bundled worker. No real large-PDF browser profile, Linux CI run, or actual server deployment was performed.

## Fix Guide

1. Restore a real quality gate: ESLint config + tests; run both before build/deploy.
2. Make deployment recoverable: versioned releases, atomic activation, URL smoke test, rollback.
3. Bound PDF resource usage and bundle the PDF.js worker.
4. Remove all guidance for shipping AI provider keys to the browser.
5. Reconcile the existing `package-lock.json` change and update release/deployment documentation.

## Release Decision

- **Preview/internal environment:** Go, provided the target Nginx directory and GitHub secrets are verified manually.
- **Public production:** Conditional go after GitHub production-environment approval, all required secrets, Nginx serving configuration, and one supervised deployment/rollback drill are verified.
