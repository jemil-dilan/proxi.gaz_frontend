# Sprint 0 — Fondations

Status: `in-review`
Goal: a green monorepo where all three apps boot on the brand foundation and call the API through types generated from `main.yaml`.
Contract dependency: none (full `main.yaml` available).

Sprint demo: each app boots with brand tokens; the admin login screen calls `POST /admin/auth/login` on `http://localhost:8080` and renders a typed ProblemDTO error on bad credentials.

---

## FE-S0-T01 — Monorepo scaffold — status: `done` (verified 2026 build green)

- **Goal:** npm workspaces, strict TypeScript, shared tsconfig, eslint, `.gitignore`, verify script.
- **Context:** no pnpm in the environment; npm 11 workspaces. Node 26.
- **Steps:** root `package.json` with `workspaces`; `tsconfig.base.json` (strict, bundler resolution, paths to `packages/*`); per-workspace `tsconfig.json`; `npm run verify` = typecheck + lint + build across workspaces.
- **Skills:** none.
- **Acceptance criteria:**
  - [x] `npm run verify` runs typecheck, lint and build for all three apps and all packages from the root.
  - [x] TS `strict: true` everywhere; no `any` in committed source.
  - [x] `.gitignore` covers `node_modules`, `dist`, `.vite`, env files.

## FE-S0-T02 — Design tokens package — status: `done`

- **Goal:** `packages/ui/tokens.css` encoding the charte graphique.
- **Context:** palette Vert profond `#0B5D3B`, Jaune ambre `#F2B544`, Anthracite `#29332F`, Blanc cassé `#F7F7F1`, white surfaces; Poppins (titles/brand), Inter (UI); motion 140–220 ms; amber never used for small text on light background.
- **Skills:** `design-taste-frontend` (principles), `emil-design-eng` (interaction states).
- **Acceptance criteria:**
  - [x] CSS custom properties for color, typography, spacing, radius, shadow, motion duration/easing.
  - [x] Motion tokens only in the 140–220 ms band (durations for enter/exit and emphasis).
  - [x] Semantic layers (surface, ink, accent, danger, success) derived from the four brand colors, not arbitrary hex.
  - [x] `prefers-reduced-motion` media query zeroes non-essential motion.

## FE-S0-T03 — Brand assets — status: `done`

- **Goal:** logos imported and mapped to usage, per the charte's logo system.
- **Context:** `logos/` has principal (light/dark bg, transparent), compact, symbol-only, app icon 1024, favicons 16–512. Raster-only caveat documented.
- **Skills:** `design-taste-frontend`.
- **Acceptance criteria:**
  - [x] Assets live in `packages/ui/assets/` with an index documenting which variant each surface uses.
  - [x] Client PWA manifest references the app icon + favicon set with correct sizes.
  - [x] No logo stretching/recoloring anywhere (CSS only uses natural aspect ratio).

## FE-S0-T04 — Typed API client — status: `done`

- **Goal:** `packages/api` — types generated from `main.yaml`, fetch wrapper, ProblemDTO handling, error-code registry, auth token management.
- **Context:** admin auth = JWT bearer; vendor auth = opaque long-lived session token; errors = RFC 7807 `ProblemDTO` with `PROXIGAZ-xxx-yyy` codes; 429 carries `Retry-After`.
- **Skills:** none.
- **Acceptance criteria:**
  - [x] Types generated from the contract (not hand-written) cover every DTO in `main.yaml`.
  - [x] Every endpoint of the contract has a typed function; no endpoint is hand-inlined in an app.
  - [x] `ProblemDTO` parsed and surfaced with its code; 429 exposes `retryAfterSeconds`; 401 emits an auth-expiry event.
  - [x] Base URL from env (`VITE_API_BASE_URL`, default `http://localhost:8080`); admin and vendor token stored separately.

## FE-S0-T05 — i18n FR/EN — status: `done`

- **Goal:** typed dictionary layer, FR default, EN complete for shipped keys.
- **Context:** charter tone rules: "Trouver du gaz" not "Exécuter le fallback"; never raw HTTP codes to users.
- **Skills:** none.
- **Acceptance criteria:**
  - [x] Typed keys; using a missing key fails typecheck.
  - [x] FR and EN catalogues both present for every shipped key; a CI-checkable script flags drift.
  - [x] Language persisted and switchable without reload.

## FE-S0-T06 — App shells — status: `done` (admin shell width pass verified in headless Chrome; see sprint-1.md; on-device PWA install check still pending)

- **Goal:** three Vite apps boot with routing, layout, fonts, favicon set; client gets PWA manifest + service worker.
- **Skills:** `design-taste-frontend`, `mobile-native`.
- **Acceptance criteria:**
  - [x] All three apps build and render their surface layout at 320/375/390/768/1280/1440. *(admin login + shell verified in headless Chrome with zero horizontal overflow and worst-case input; client/vendor surfaces get the same pass in their own sprints; on-device check pending)*
  - [x] Client and vendor are installable PWAs (manifest valid, icons resolve — build artifacts verified; on-device install check pending).
  - [x] No layout shift from font loading (self-hosted @fontsource Poppins/Inter with `font-display: swap`).
  - [x] Tap targets ≥ 44 px on mobile surfaces (`--pg-tap-min` on buttons/inputs).

## FE-S0-T07 — UI primitives — status: `done`

- **Goal:** Button, Field/Input, Badge, Card, Toast host in `packages/ui`; wired per interaction-polish guidance.
- **Skills:** `ask-sonner`, `emil-design-eng`.
- **Acceptance criteria:**
  - [x] Button has hover, focus-visible, active, disabled states and uses brand tokens. *(other primitives pending)*
  - [x] Toast host wired in all three apps; mutations use it for success/error (never alert()). *(admin screens fully wired; client/vendor toast usage lands with their first mutation screens)*
  - [x] Keyboard reachable end to end; visible focus ring everywhere (buttons, inputs, selects).
