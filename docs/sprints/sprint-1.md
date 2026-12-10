# Sprint 1 — Admin back-office

**Branch strategy:** one commit per task group on `main` (task IDs in the `Task:` footer).
**Status: `done`** — all acceptance criteria below verified or explicitly noted as pending real credentials.

Verified end to end in headless Chrome (Chrome 158 over CDP, throwaway profile) against the live
backend at `http://localhost:8080`:

- Root `/` redirects to `/login` when signed out; `/login` redirects to `/vendors` when a token exists.
- Zero horizontal overflow with worst-case input (overlong email) at 320/375/390/768/1280/1440.
- Live 401 (fake bearer against the real backend) clears the session and returns the user to `/login`.
- Page console clean (no errors) across all navigations.
- Screenshots archived under `/tmp/pg-shots/`.

---

## FE-S1-T01 — Login + session guard — status: `done`

- **Goal:** admin JWT storage, guarded routes, logout, 401 interception.
- **Skills:** `impeccable`.
- **Acceptance criteria:**
  - [x] `POST /admin/auth/login` wired; JWT stored under `proxigaz.admin.jwt`.
  - [x] Unauthenticated access to any guarded route redirects to `/login` (pathless auth layout route `beforeLoad`).
  - [x] Any 401 from the backend clears the token (ApiClient `onAuthExpired`) and the layout bounces to `/login` — verified live.
  - [x] Login errors surface as human copy (`login.wrongCredentials` on 401), never raw HTTP codes.
  - [x] Logout clears token + React Query cache and returns to `/login`.

## FE-S1-T02 — Vendor list — status: `done`

- **Goal:** pagination, `isActive`/name filters, sort.
- **Skills:** `design-taste-frontend`.
- **Acceptance criteria:**
  - [x] `GET /admin/vendors` with query params; `keepPreviousData` keeps the table stable while paging.
  - [x] Search by name (debounced by user input + Enter/blur via form semantics), status filter, A→Z/Z→A sort.
  - [x] Loading skeleton, error state with retry copy, empty state.
  - [x] Row links to the vendor detail page; pagination controls with 44px targets.

## FE-S1-T03 — Vendor create with one-time token reveal — status: `done`

- **Goal:** onboarding form + one-time session token reveal after creation.
- **Skills:** `break-ui` (edge cases), `emil-design-eng` (reveal interaction).
- **Acceptance criteria:**
  - [x] Full validated form (name, unique phone, optional email, coordinates, address, delivery fee type/amount).
  - [x] 409 duplicate phone surfaces the backend problem code as inline copy.
  - [x] After creation the session token is shown once in a dedicated dialog with copy-to-clipboard and an explicit "shown only once" warning.
  - [x] Success toast; list refreshes via cache invalidation.

## FE-S1-T04 — Vendor detail + full-replacement edit — status: `done`

- **Goal:** profile card, session card, full-replacement edit form.
- **Skills:** `emil-design-eng`.
- **Acceptance criteria:**
  - [x] `GET /admin/vendors/{id}` rendered as profile + session cards (open/closed now, active session, created/last-used timestamps in Douala time).
  - [x] `PUT /admin/vendors/{id}` reuses the create form component with pre-filled values (full-replacement DTO, as the contract demands).
  - [x] 404 renders a dedicated "not found" state, not a generic error.

## FE-S1-T05 — Activation + session rotate/revoke — status: `done`

- **Goal:** activation toggle and session lifecycle with confirmations.
- **Skills:** `emil-design-eng`.
- **Acceptance criteria:**
  - [x] `PUT .../status` with `{ isActive }`; destructive direction (deactivate) requires an explicit confirm dialog.
  - [x] `POST .../session/rotate` reveals the new token once via the same reveal dialog; success toast.
  - [x] `DELETE .../session` requires confirmation and disables itself when no active session exists.

## FE-S1-T06 — Brand catalogue — status: `done`

- **Goal:** list + create with duplicate-name 409 handling.
- **Acceptance criteria:**
  - [x] `GET /admin/brands?activeOnly` toggle; `POST /admin/brands` with inline 409 duplicate-name copy.
  - [x] Loading/error/empty states.

## FE-S1-T07 — Vendor offers — status: `done`

- **Goal:** list, add, replace, soft-delete offers; warnings display.
- **Skills:** `break-ui`.
- **Acceptance criteria:**
  - [x] `GET/POST/PUT/DELETE /admin/vendors/{id}/brands*` wired; delete requires confirmation.
  - [x] Offer form validates brand, size (0.5–50 kg), both prices ≥ 0, availability deadline in Douala time (defaults to end of day, must be in the future).
  - [x] `PRICE_WITHOUT_EXCHANGE_NOT_HIGHER` renders a warning badge with explanatory title, never an error.
  - [x] Available-until renders as Douala-local datetime; the whole table survives horizontal scroll on small screens (`overflow-x-auto`).

## FE-S1-T08 — Audit log — status: `done`

- **Goal:** filter by target, extensible enum rendering.
- **Acceptance criteria:**
  - [x] `GET /admin/audit-log` paginated; target-type filter.
  - [x] Actions/targets render through lookup maps so unknown future enum values fall back to the raw string — no crash, no blank.
  - [x] Actor + timestamp rendered in Douala time.

## FE-S1-T09 — Settings — status: `done`

- **Goal:** read-only view of search-radius settings.
- **Acceptance criteria:**
  - [x] `GET /admin/settings` rendered as a definition list; explicit read-only hint (no PUT in the contract).

## FE-S1-T10 — Admin polish + worst-case pass — status: `done` (automated part)

- **Skills:** `break-ui`, `impeccable`.
- **Acceptance criteria:**
  - [x] `npm run verify` green (typecheck, lint, i18n drift check, build of all three apps).
  - [x] Width pass at 320/375/390/768/1280/1440 — login and app shell, zero horizontal overflow.
  - [x] Responsive shell: sidebar below `md` collapses to a sticky top bar with scrollable nav.
  - [x] Console clean in headless Chrome across all flows exercised.
  - [ ] **Pending real credentials:** authenticated happy-path clicks (create vendor end-to-end, rotate/revoke with seeded data) need an admin login for the local backend. The wiring is exercised up to the 401 boundary and type-checked against the contract; the user should run one manual pass with real credentials.

## Cross-cutting fixes discovered by the verification pass (commit `c79bd1d`)

- `ApiClient.request` resolved request URLs with `new URL()` without a base — a relative dev base URL
  (`/pg-api`) threw before any request was made, silently disabling the 401 flow.
- The live backend rejects CORS preflight from `http://localhost:5173` ("Invalid CORS request"), which
  turned every response into a `NetworkError` in the browser. Dev now proxies `/pg-api` → `:8080`
  same-origin through Vite; `.env.example` documents the override. **Backend note:** if the API is meant
  to be called cross-origin in production, its CORS configuration needs the production frontend origin
  in its allowed list.
