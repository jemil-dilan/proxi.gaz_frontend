# Sprint 2 — Client PWA: nearby search + quote

**Branch strategy:** one commit per task group on `main` (task IDs in the `Task:` footer).
**Status: `done`** — all acceptance criteria below verified in the browser, or explicitly marked contract-blocked / hardware-pending.

Verified in headless Chrome (Chrome 158 over CDP, 390×844 mobile viewport, throwaway profile)
against the Vite dev server on `http://localhost:5174`. Because the backend currently returns
**401 on every API route** (including contract-public ones — only `/actuator/health|info` respond
200, see "Backend issues" below), the API layer was verified by intercepting `/pg-api/*` at the
CDP network layer and serving contract-shaped responses generated from `packages/api/src/schema.d.ts`.
Request payloads and query params were asserted from the captured outgoing requests, so when the
backend security issue is fixed the integration should hold; a live re-run is still required.

- Location gate initial state, denied copy, city presets, choose-on-map: all render and transition correctly (`/tmp/pg-shots/s2-gate-*.png`).
- Vendor cards render name, open pill, distance (`450 m`, `1,2 km` via `Intl`), station tag, rating chip, per-offer prices, delivery footer (`s2-list.png`).
- Filters drive real query params: `?brand=Sosu`, `&sizeKg=12.5` observed in captured request URLs.
- Quote sheet re-prices live across all three toggle states — captured request bodies: `{hasEmptyBottle:true,isPickup:true}` → total 3 250; `{true,false}` → 3 750; `{false,false}` → 5 000; labels switch between "avec échange" / "sans échange", fee shows "Gratuit" at 0 (`s2-quote-*.png`).
- Map view: Leaflet map + user marker + radius circle + honest no-pins note + top-3 cards (`s2-map.png`).
- Picking mode (from header chip and from choose-on-map): full-screen map, tap hint, cancel returns (`s2-picking-retry.png`).
- All 11 scripted assertions pass; screenshots archived under `/tmp/pg-shots/`; CDP script at `/tmp/pg-cdp-scratch/cdp-client-s2.mjs`.

---

## FE-S2-T01 — Geolocation + manual fallback — status: `done`

- **Goal:** get the client's position, with usable fallbacks when geolocation fails.
- **Skills:** `mobile-native`.
- **Acceptance criteria:**
  - [x] `useLocation()` state machine: `idle → locating → ready | denied | error`; auto-restores the last position from `localStorage` (`proxigaz.client.position`).
  - [x] Restored coordinates validated against the Cameroon bbox (lat 1.6–13.1, lng 8.4–16.2); invalid entries discarded.
  - [x] Denied/error states show human copy plus fallbacks: six city presets (Douala, Yaoundé, Bafoussam, Bamenda, Garoua, Maroua) and "Choisir sur la carte" — verified in browser.
  - [x] Choose-on-map seeds a provisional position (Douala centre) and enters picking mode so the user places the real point — verified in browser.
  - [x] Map-picked positions are persisted with `source: 'map'` and survive reload.
  - [ ] **Pending hardware:** real-device GPS accuracy + permission prompt behaviour cannot be verified from this environment.

## FE-S2-T02 — Leaflet map — status: `done` (reduced scope, contract gap)

- **Goal:** show nearby vendors on a map.
- **Skills:** `mobile-native`, `animation-performance` (marker pulse reduced-motion aware).
- **Acceptance criteria:**
  - [x] Map renders with OSM tiles, themed to the brand, zoom control bottom-right, attribution intact.
  - [x] User position marker (pulsing, `prefers-reduced-motion` respected) and a circle showing the radius actually returned by the API.
  - [x] Position/radius updates move marker/circle via `setLatLng`/`setRadius` — no map re-creation, no tile refetch.
  - [x] ~~Vendor pins with card↔marker sync~~ **Impossible:** `NearbyVendorDTO` carries no latitude/longitude. The map honestly shows position + radius only, with a note that vendors are listed beside it with distances. **Backend gap filed below.**

## FE-S2-T03 — List view + map/list toggle — status: `done`

- **Goal:** the primary results surface.
- **Skills:** `impeccable`, `mobile-native`.
- **Acceptance criteria:**
  - [x] Segmented map/list toggle; list shows all vendors (nearest first, per contract), map view shows the map + first 3 cards.
  - [x] Open badge, distance, station tag, rating chip (only when `ratingCount > 0`), per-offer buttons with prominent with-exchange price and "sans bouteille vide" sub-price.
  - [x] Results meta line: "N vendeur(s) ouvert(s) dans un rayon de X km" using `radiusMeters` from the response.
  - [x] Pending → skeletons; error → retry state; empty → dedicated empty state.

## FE-S2-T04 — Brand/size filters — status: `done`

- **Goal:** narrow the search server-side.
- **Skills:** `design-taste-frontend`.
- **Acceptance criteria:**
  - [x] Brand text input maps to `?brand=`, size select to `?sizeKg=` — both observed in captured request URLs.
  - [x] Size options merge common sizes (6, 12.5 kg) with sizes seen in the response, de-duplicated and sorted.
  - [x] `keepPreviousData` keeps results stable while filters change; filters are part of the query key.

## FE-S2-T05 — Card↔marker sync — status: `done` (reduced)

- **Goal:** tapping a card highlights its pin and vice versa.
- **Acceptance criteria:**
  - [x] Reduced to a selected-card ring (`aria-current` + green ring) since pins don't exist; quote selection highlights the source card.
  - [ ] Full marker sync opens automatically once the backend adds coordinates to `NearbyVendorDTO`.

## FE-S2-T06 — Quote sheet — status: `done`

- **Goal:** exact price before ordering.
- **Skills:** `emil-design-eng`, `mobile-native`, `animate` (sheet transitions).
- **Acceptance criteria:**
  - [x] `POST /orders/quote` runs as a query keyed `['quote', brandLinkId, hasEmptyBottle, isPickup]`; every toggle combination re-prices instantly (verified: 3 request bodies, 3 distinct totals).
  - [x] Breakdown shows unit price (label follows the empty-bottle toggle), delivery fee ("Gratuit" when 0), green total; `aria-live` busy region while fetching.
  - [x] Freshness note ("Prix valables maintenant…") below the breakdown.
  - [x] Order CTA present but disabled ("Commander (bientôt)") — T09 is contract-blocked.
  - [x] Backdrop click and Fermer close the sheet; safe-area bottom padding.

## FE-S2-T07 — 429 / no-store handling — status: `done`

- **Goal:** respect the API's caching and rate-limit contract.
- **Acceptance criteria:**
  - [x] Both endpoints fetched with React Query `staleTime: 0`, `gcTime: 60s`; no cross-session caching; responses treated as `no-store` (nothing persisted).
  - [x] 429 renders dedicated rate-limit copy (wait message), never an automatic retry storm (`retry: false` on both queries; the global retry policy never retries 4xx).
  - [x] Network failures and 5xx get distinct copy from generic errors.

## FE-S2-T08 — Performance & skeletons — status: `done`

- **Goal:** perceived speed on mid-range phones.
- **Skills:** `animation-performance`, `mobile-native`.
- **Acceptance criteria:**
  - [x] Skeletons for the vendor list and the quote breakdown; `placeholderData: keepPreviousData` on both queries so filter changes don't flash empty.
  - [x] Bundle: client JS 280.9 kB (87.2 kB gzip) including Leaflet; leaflet CSS imported once.
  - [x] PWA precache 15 entries (293 kB) — no new service-worker churn.
  - [ ] **Pending hardware:** frame-rate on a low-end device.

## FE-S2-T09 — Order submission — status: `blocked` (contract)

- **Goal:** place an order from the quote sheet.
- **Acceptance criteria (unmet, all backend-side):**
  - [ ] No order-creation endpoint exists in `contracts/main.yaml` — the quote response carries no order path and `POST /orders/quote` explicitly writes nothing.
  - [x] UI prepared: CTA rendered disabled with "(bientôt)" so the flow is honest; unblocking is a one-commit change once the contract ships the endpoint.

## FE-S2-T10 — Browser verification + docs — status: `done`

- **Acceptance criteria:**
  - [x] Full scripted pass (11/11 assertions) — see summary above.
  - [x] `npm run verify` (typecheck + eslint + i18n sync + 3 builds) green.
  - [x] Screenshots archived; sprint doc written; backend gaps filed.

---

## Backend issues found (blockers for live integration)

1. **Every API route returns 401** — `GET /vendors/nearby`, `POST /orders/quote`, even `GET /v3/api-docs` respond 401 with an empty body, although the contract marks nearby/quote `security: []` (public). Only `/actuator/health|info|` respond 200. Looks like the security filter chain is not whitelisting the public endpoints. All frontend verification had to run against contract-shaped mocks.
2. **`NearbyVendorDTO` has no `latitude`/`longitude`** — map pins for vendors are impossible. Recommend adding optional coordinates to the DTO (vendors already have coordinates in the admin model); the frontend will light up pins + card↔marker sync the moment they arrive.

## Mobile checks that require a real device (cannot be done here)

- GPS accuracy and time-to-first-fix; permission prompt appearance (denied path was tested via headless denial).
- Frame pacing of the marker pulse and sheet animation on a low-end phone.
- Safe-area insets on a notched device (`env(safe-area-inset-*)` is wired but unverified visually).
- OSM tile behaviour on a flaky mobile connection.
