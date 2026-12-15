# ProxiGaz — Frontend

Monorepo for the three ProxiGaz surfaces: client PWA, vendor dashboard, admin back-office.

- **Plan:** `docs/MASTER_PLAN.md` (sprints, tasks, conventions, Definition of Done)
- **Sprint 0:** `docs/sprints/sprint-0.md`
- **API contract:** `contracts/main.yaml` (OpenAPI 3.0.3) — the single source of truth for every endpoint and DTO

## Stack

React 19 + Vite + TypeScript (strict) · TanStack Query · Tailwind CSS v4 driven by brand tokens · self-hosted Poppins/Inter · vite-plugin-pwa.

## Layout

```
apps/
  client/   Client PWA — find, compare, quote, order   (port 5174)
  vendor/   Vendor dashboard PWA                        (port 5175)
  admin/    Admin back-office                           (port 5173)
packages/
  api/      Typed API client generated from contracts/main.yaml
  ui/       Design tokens (charte graphique), brand assets, primitives
  i18n/     FR/EN typed messages
contracts/  OpenAPI contract copy (regenerate types from here)
scripts/    typecheck + i18n drift checks
```

## Commands

```bash
npm install              # bootstrap
npm run verify           # typecheck + lint + i18n check + build (all workspaces)
npm run dev:admin        # admin back-office on :5173
npm run dev:client       # client PWA on :5174
npm run dev:vendor       # vendor dashboard on :5175
npm run generate:api     # regenerate API types after contracts/main.yaml changes
```

## Configuration

Copy `.env.example` to `.env` in each app you run (or set `VITE_API_BASE_URL`).
Default API base URL: `http://localhost:8080`.

## Working on a task

1. Find the task in `docs/MASTER_PLAN.md` and its sprint file in `docs/sprints/`.
2. Branch = task ID, e.g. `feat/fe-s1-t02-vendor-list`.
3. Commits follow Conventional Commits with a `Task:` footer — see `docs/MASTER_PLAN.md` §4.
4. A task is done only when every acceptance criterion in its sprint file is verified
   and `npm run verify` is green.
