# ProxiGaz — Frontend Master Implementation Plan

Version 1.0 — generated from the complete ProxiGaz brand & product kit and the OpenAPI contract (`main.yaml`, v0.1.0-dev).

Sources used to build this plan:

| Source | What it contributed |
|---|---|
| `Specification_Plateforme_Gaz_Cameroun_v1.5.pdf` (cadrage v1.5) | Anti-abus rules, fallback constraints, gate principle |
| `MVP_Specification_Plateforme_Gaz_v1.2.pdf` | Scope, stack decision, sprint order, state machine, KPIs |
| `reference_Cadrage_v1.4.pdf` | Go/No-Go thresholds, notifications, escalation |
| `Plan_Test_Manuel_Gaz_2-3_semaines.pdf` | Real operator workflow the app must automate |
| `Charte_Graphique_ProxiGaz.pdf` | Palette, typography, logo system, motion rules, UX content rules |
| `README.txt` + `logos/` | Brand assets to ship in the frontend |
| `main.yaml` (OpenAPI 3.0.3) | Every endpoint, DTO and error shape the frontend consumes |

---

## 1. Product surfaces

ProxiGaz frontend is **three surfaces in one monorepo**, sharing one API client, one design system and one i18n layer:

| Surface | App path | Users | Core jobs |
|---|---|---|---|
| **Client PWA** | `apps/client` | Gas buyers on phones | Find nearby open vendors, compare offers, quote a total, order, track, rate |
| **Vendor dashboard** | `apps/vendor` | Gas vendors | See incoming orders, confirm/refuse, toggle shop open/closed, toggle offer availability |
| **Admin back-office** | `apps/admin` | ProxiGaz operators | Manage vendors, sessions, brand catalogue, offers, audit log, settings |

## 2. Architecture

```
proxigaz-frontend/
├── apps/
│   ├── client/        # Client PWA (Vite + React + TS, vite-plugin-pwa)
│   ├── vendor/        # Vendor dashboard PWA
│   └── admin/         # Admin back-office (desktop-first)
├── packages/
│   ├── api/           # Typed API client generated from main.yaml + ProblemDTO handling
│   ├── ui/            # Design system: tokens, primitives, brand assets
│   └── i18n/          # FR/EN message catalogues
├── docs/              # This plan, per-sprint task files, conventions
└── tooling/           # Shared eslint/tsconfig (kept inline if trivial)
```

**Stack (fixed):** React 19 + Vite + TypeScript, TanStack Query (server state), TanStack Router (routing), Leaflet + OpenStreetMap (map, per MVP spec), Tailwind CSS driven by brand tokens, `vite-plugin-pwa` for the client and vendor apps, i18n via a typed lightweight layer.

**Contract discipline (non-negotiable):** every network call goes through `packages/api`, whose types are generated from `main.yaml`. No hand-written DTO types. When the backend contract changes, regenerate and fix compile errors before any feature work. Errors are always `ProblemDTO` (RFC 7807) — handled once, centrally, including the `PROXIGAZ-xxx-yyy` code registry and `Retry-After` on 429.

### Contract coverage audit (from `main.yaml`)

| Endpoint group | Status | Used by |
|---|---|---|
| `POST /admin/auth/login`, `GET /admin/auth/me` | Ready | Admin |
| `GET/POST /admin/vendors`, `GET/PUT /admin/vendors/{id}`, `PUT .../status`, `POST/DELETE .../session` | Ready | Admin |
| `GET/POST /admin/brands` | Ready | Admin |
| `GET/POST /admin/vendors/{id}/brands`, `PUT/DELETE .../brands/{linkId}` | Ready | Admin |
| `GET /admin/settings`, `GET /admin/audit-log` | Ready | Admin |
| `GET /vendor/session` | Ready | Vendor |
| `GET /vendor/brands`, `PUT .../availability` | Ready | Vendor |
| `PUT /vendor/open-status` | Ready | Vendor |
| `GET /vendors/nearby` | Ready | Client |
| `POST /orders/quote` | Ready | Client |
| `POST /orders` (submit), tracking, fallback, 4-digit code, reviews | **NOT IN CONTRACT** | Client + Vendor — **blocked** until backend ships these endpoints (backend Sprint 3) |
| `GET/POST/PUT/DELETE /demo` | Scaffold only | Not used in production UI |

The order flow UI (order submission, offer tracking timeline, vendor confirm/refuse dashboard, fallback stepper, 4-digit delivery code, reviews) is fully designed in Sprint 3 below but **cannot pass acceptance until the backend contract exposes those endpoints**. Tasks are marked `CONTRACT-BLOCKED`.

## 3. Task nomenclature

Every task has a stable ID used in branches, commits, PRs and the task files:

```
FE-S{sprint}-T{task number two digits}-{kebab-case-slug}
```

Examples: `FE-S1-T03-admin-vendor-table`, `FE-S2-T01-nearby-map-view`.

Rules:
- IDs are never reused or renumbered; a cancelled task keeps its ID with status `cancelled`.
- One task = one branch = one PR. Branch name = the task ID (e.g. `feat/fe-s1-t03-admin-vendor-table`).
- Each task lives in `docs/sprints/sprint-N.md` with: goal, context (docs + endpoints), skills to load, steps, acceptance criteria, verification method, and status (`pending | in-progress | in-review | done | cancelled | contract-blocked`).

## 4. Commit conventions

Conventional Commits, scope = workspace or concern:

```
<type>(<scope>): <imperative summary, lowercase, no period>

[optional body: what and why, task ID reference]

Task: FE-S1-T03
```

- Types: `feat`, `fix`, `refactor`, `docs`, `chore`, `test`, `perf`, `a11y`, `design`.
- Scopes: `client`, `vendor`, `admin`, `api`, `ui`, `i18n`, `root`.
- Task ID is always present in the footer. One commit should reference exactly one task (a task may have many commits).
- Example: `feat(admin): vendor list with filters and pagination` + `Task: FE-S1-T03`.

## 5. Definition of Done — per task

A task may be marked `done` only when **all** of these hold:

1. Acceptance criteria in the task entry are each explicitly verified (not assumed).
2. `tsc --noEmit` and `eslint` pass in every touched workspace.
3. Production build succeeds (`vite build`) for every touched app.
4. UI verified at the charter's mandatory widths: 320, 375, 390, 768, 1280, 1440 px (client/vendor at 320–390 first; admin at 1280+ first).
5. All user-facing strings go through i18n (FR + EN present, no raw literals in components).
6. Errors render per the charter's tone rules ("Réessayer", never "Erreur 500"); every mutation has loading, error and success feedback; `prefers-reduced-motion` respected for any animation added.
7. No console errors in the browser during a manual pass of the touched flow.
8. Brand rules respected: correct logo variant, correct color usage (no small amber text on light background), contrast checked.

## 6. Sprint gate

A sprint is complete only when: every non-blocked task is `done`, the sprint's demo scenario passes end-to-end against the local backend (`http://localhost:8080`), and a sprint review note is appended to `docs/sprints/sprint-N.md` (what shipped, what slipped, decisions taken).

## 7. Skill map (loaded via the `skill` tool when a task starts)

| Skill | Used in |
|---|---|
| `design-taste-frontend` | All visual work: S0 tokens/shell, S1 admin, S2 client search |
| `impeccable` | Any UI design/polish review task (S1, S2, S3 review gates) |
| `emil-design-eng` | Component interaction polish: toggles, selects, press/hover states (S1–S3) |
| `animate` | Building each new animation (S2 vendor selection sync, S3 stepper) |
| `choreograph` | Grouped motion: search results entrance, order timeline (S2, S3) |
| `animation-performance` | Map + list scroll performance, skeletons (S2) |
| `mobile-native` | Client & vendor PWA feel: safe areas, tap targets, 100vh, zoom (S2, S3) |
| `apple-design` | Spring/gesture feel review of map interactions (S2 polish) |
| `gestures` | Swipeable vendor cards / pull-to-refresh on results (S2 optional) |
| `break-ui` | Worst-case data pass on every list/form before marking `done` (all sprints) |
| `remove-animations` | Sprint 5 hardening pass — strip motion that serves nothing |
| `ask-sonner` | Toast layer wiring and usage (S1 onwards) |
| `find-animation-opportunities` | Pre-Sprint-5 audit of what should animate |
| `improve-animations` / `review-animations` | Sprint 5 motion audit |
| `find-skills` | Any need outside the list above |

## 8. Sprint plan

Mapping to the MVP spec's backend sprints: the backend contract already covers its Sprint 1 (admin + vendors + sessions + vendor_brands + open status) and part of Sprint 2 (nearby + quote). Orders, fallback, codes, reviews (backend Sprint 3) are absent from `main.yaml` — frontend Sprint 3 is therefore `contract-blocked` until the backend publishes those endpoints.

### Sprint 0 — Fondations (no backend dependency)

Goal: a green monorepo where all three apps boot, share tokens, and call the API through generated types.

| ID | Task | Skills | Contract |
|---|---|---|---|
| FE-S0-T01 | Monorepo scaffold: npm workspaces, TS strict, eslint, git conventions file, CI-less verify script | — | — |
| FE-S0-T02 | Design tokens package from charte graphique (palette, Poppins/Inter, spacing, radii, motion 140–220ms) | `design-taste-frontend` | — |
| FE-S0-T03 | Brand assets: import logos/ with usage map (principal, compact, symbole, favicon set, dark-background variant) | `design-taste-frontend` | — |
| FE-S0-T04 | Typed API client from `main.yaml`: DTOs, ProblemDTO handler, error code registry, bearer auth (admin JWT + vendor opaque token), base URL env | — | full |
| FE-S0-T05 | i18n FR/EN layer + first catalogue (common strings, error tone rules) | — | — |
| FE-S0-T06 | Three app shells: client PWA (manifest, service worker, favicon set), vendor, admin; routing + layout per surface | `design-taste-frontend`, `mobile-native` | — |
| FE-S0-T07 | Toast + form primitives in `packages/ui`; wire `ask-sonner` guidance | `ask-sonner`, `emil-design-eng` | — |

**Sprint demo:** each app boots on the brand foundation; admin login screen calls `POST /admin/auth/login` against localhost:8080 and shows a typed ProblemDTO error on bad credentials.

### Sprint 1 — Admin back-office (contract-complete)

Goal: operators run the vendor network end to end.

| ID | Task | Skills | Contract |
|---|---|---|---|
| FE-S1-T01 | Login + session guard (JWT storage, 401 interception, logout) | `impeccable` | `/admin/auth/*` |
| FE-S1-T02 | Vendor list: pagination, isActive/name filters, sort | `design-taste-frontend` | `GET /admin/vendors` |
| FE-S1-T03 | Vendor create (onboarding) with one-time session token reveal | `break-ui` | `POST /admin/vendors` |
| FE-S1-T04 | Vendor detail + full-replacement edit form | `emil-design-eng` | `GET/PUT /admin/vendors/{id}` |
| FE-S1-T05 | Vendor activation toggle + session rotate/revoke with confirmations | `emil-design-eng` | `.../status`, `.../session` |
| FE-S1-T06 | Brand catalogue: list + create with duplicate-name 409 handling | — | `/admin/brands` |
| FE-S1-T07 | Vendor offers: list, add, replace, soft-delete offers; warnings display (`PRICE_WITHOUT_EXCHANGE_NOT_HIGHER`) | `break-ui` | `/admin/vendors/{id}/brands*` |
| FE-S1-T08 | Audit log page: filter by target, extensible enum rendering, metadata viewer | — | `/admin/audit-log` |
| FE-S1-T09 | Settings page (read-only) | — | `/admin/settings` |
| FE-S1-T10 | Admin polish + `break-ui` worst-case pass (long names, empty states, 100-page pagination) | `break-ui`, `impeccable` | — |

**Sprint demo:** create a vendor onboarding → copy token → add offers → activate → see every action in the audit log.

### Sprint 2 — Client PWA vertical slice (nearby + quote)

Goal: a buyer on a phone finds gas and knows the exact total. (Order submission awaits contract.)

| ID | Task | Skills | Contract |
|---|---|---|---|
| FE-S2-T01 | Geolocation + manual location fallback (quartier entry, per charter: search works if geolocation refused) | `mobile-native` | — |
| FE-S2-T02 | Nearby map (Leaflet + OSM) with vendor markers, radius display from `radiusMeters` | `design-taste-frontend` | `GET /vendors/nearby` |
| FE-S2-T03 | Equivalent list view, toggle map/list, distance + open badge rendering | `impeccable` | `GET /vendors/nearby` |
| FE-S2-T04 | Brand + size filters; brand name matching semantics | `emil-design-eng` | query params |
| FE-S2-T05 | Vendor selection: card/list ↔ marker sync, subtle highlight (charter motion rule) | `animate`, `choreograph` | — |
| FE-S2-T06 | Quote flow: empty-bottle toggle, pickup vs delivery, exact total breakdown (gaz / consigne / livraison) before any confirmation | `impeccable` | `POST /orders/quote` |
| FE-S2-T07 | Rate-limit (429 + Retry-After) and no-store freshness handling | — | error contract |
| FE-S2-T08 | Performance + skeletons pass on map/list | `animation-performance` | — |
| FE-S2-T09 | Order submission + confirmation UI | — | **contract-blocked** |
| FE-S2-T10 | Gesture pass on result cards (optional) | `gestures` | — |

**Sprint demo:** geolocate → filter 12,5 kg Total → pick vendor on map → quote with/without consigne, pickup vs delivery → exact total in FCFA.

### Sprint 3 — Order flow, tracking, vendor dashboard

Goal: the client orders, the vendor confirms, the bottle is delivered and verified. **Partially contract-blocked.**

| ID | Task | Skills | Contract |
|---|---|---|---|
| FE-S3-T01 | Vendor session bootstrap (`GET /vendor/session`), token storage, inactive-vendor 403 handling | — | ready |
| FE-S3-T02 | Vendor open/closed master toggle | `emil-design-eng` | `PUT /vendor/open-status` ready |
| FE-S3-T03 | Vendor offer list + availability switch (on until end of day Africa/Douala default) | `emil-design-eng`, `mobile-native` | `GET/PUT /vendor/brands*` ready |
| FE-S3-T04 | Order submission & tracking timeline (stepper per state machine: En attente → Confirmée → En cours → Livrée → Vérifiée) | `animate`, `choreograph` | **contract-blocked** |
| FE-S3-T05 | Vendor dashboard incoming-order alert + confirm/refuse | `mobile-native` | **contract-blocked** |
| FE-S3-T06 | Fallback stepper (max 3 offers, 10–12 min, client accepts new total) | `animate` | **contract-blocked** |
| FE-S3-T07 | 4-digit delivery code entry (max 3 tries) + "Vérifiée" confirmation | — | **contract-blocked** |
| FE-S3-T08 | Reviews after client confirmation | — | **contract-blocked** |
| FE-S3-T09 | Web Push subscription + notification UX | `mobile-native` | contract (channel) |
| FE-S3-T10 | Timeline only updates after server confirmation (charter rule) + reduced-motion pass | `animation-performance` | — |

### Sprint 4 — Robustesse & terrain

| ID | Task | Skills |
|---|---|---|
| FE-S4-T01 | Offline/instability UX: cache strategy per endpoint freshness (nearby/quote never cached stale — charter rule) | `mobile-native` |
| FE-S4-T02 | Escalade manuelle affordances (5 min no-answer states) | — |
| FE-S4-T03 | Anti-abus UX: max 2 active orders per phone number messaging | — |
| FE-S4-T04 | Full a11y pass: contrast, keyboard, text+color+icon states (charter requirement) | `impeccable` |
| FE-S4-T05 | `break-ui` across all three apps with the worst-case dataset | `break-ui` |

### Sprint 5 — Motion audit & launch gate

| ID | Task | Skills |
|---|---|---|
| FE-S5-T01 | `find-animation-opportunities` audit, implement what's missing | `find-animation-opportunities`, `animate` |
| FE-S5-T02 | Remove decorative motion; final `remove-animations` pass | `remove-animations` |
| FE-S5-T03 | Motion audit report + fixes | `review-animations` / `improve-animations` |
| FE-S5-T04 | Launch checklist from the charte: widths, contrast, keyboard, logo rules, no fake data, minimal personal data | `impeccable` |

## 9. Verification workflow per task

1. Load the mapped skills.
2. Implement with the minimal diff discipline; new UI follows `packages/ui` primitives.
3. Run: `npm run verify` (typecheck + lint + build across workspaces).
4. Manual pass at the mandatory widths against `http://localhost:8080`.
5. Tick each acceptance criterion in `docs/sprints/sprint-N.md`; anything unverified keeps the task open.

## 10. Environment

- API base URL: `http://localhost:8080` (dev), production later via env.
- Admin auth: JWT bearer (`LoginResponseDTO.accessToken`, `expiresIn` seconds).
- Vendor auth: opaque long-lived session token, issued once by admin onboarding/rotation — the vendor dashboard needs a token-intake screen (paste/scan token) since there is no vendor login endpoint.
- All timestamps UTC from the API; all display times in `Africa/Douala`.
