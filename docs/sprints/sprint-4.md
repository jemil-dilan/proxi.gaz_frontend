# Sprint 4 — Order submission + map pins (contract-update sprint)

**Note on numbering:** this sprint deviates from `docs/MASTER_PLAN.md`'s Sprint 4 list. The
backend shipped a contract update (`POST /orders`, vendor coordinates) and the order-submission
work that was contract-blocked in Sprint 3 (FE-S3-T04…T08) became unblocked, so it was pulled
forward. Commit footers use `FE-S4-T01` for order submission and reopen `FE-S2-T02` for the map
pins. The master plan's robustness tasks will be renumbered when the order lifecycle ships.

**Status: `done` (except reviews + push, still contract-blocked)** — the second contract update
shipped the rest of the order lifecycle (`GET /orders/{publicRef}` with `X-Tracking-Token`,
cancel, reception, `GET /vendor/orders`, accept, start, handover); FE-S4-T03/T04 below cover it.

Verified in headless Chrome (CDP, 390×844 mobile viewport) against the Vite dev server on
`http://localhost:5174` (client) and `:5175` (vendor). The backend still answers 401 on all API
routes, so verification again ran against contract-shaped CDP mocks (`/tmp/pg-cdp-scratch/cdp-client-s4.mjs`,
`cdp-vendor-s4-smoke.mjs`; screenshots `/tmp/pg-shots/s4-*.png`). `npm run verify` is green
(typecheck + eslint + i18n 243 keys + 3 builds).

- A — Map pins: two vendors with coordinates render as pins; the "no pins" note disappears (`s4-map-pins.png`).
- B — Quote sheet: "Commander" CTA opens the order form.
- C — 409 price change: first submit answered 409 + `currentQuote` (3 750 → 3 900) — notice shown, new total rendered, resubmit sends `quotedTotal: 3900` (`s4-price-changed.png`).
- D — Order success: `201` → public reference `P9Q4W7C2` displayed, one-time tracking token stored in `localStorage.proxigaz.client.lastOrder` (`s4-order-success.png`).
- E — Wire bodies asserted: `{clientPhone, brandLinkId, hasEmptyBottle, isPickup, clientLandmark, clientLocation:{latitude,longitude}, quotedTotal}`; delivery adds the landmark, pickup omits it.
- Vendor smoke (after the ApiClient fix): dashboard, open-status PUT (empty 200), availability PUT (empty 200), 404 rollback + toast, 403 inactive — all PASS (`s4-vendor-*.png`).

---

## FE-S4-T01 — Order submission — status: `done`

- **Goal:** turn the quote into a real order without leaving the sheet.
- **Skills:** `mobile-native` (tel input, tap targets), `emil-design-eng` (inline error placement, no toasts for form errors).
- **Acceptance criteria:**
  - [x] `POST /orders` with exactly the contract body; quoted total comes from the live quote query.
  - [x] Phone (`type=tel`, E.164 placeholder, ≤32 chars) and landmark (delivery only, 3–200 chars) validated by the browser + surfaced from server field errors.
  - [x] 409 with `currentQuote`: sheet updates the price display, shows a "price changed" notice, resubmit uses the fresh total — verified on the wire.
  - [x] 409 without `currentQuote` (e.g. max 2 active orders), 404 (offer gone) and network errors get human inline copy.
  - [x] 201: success screen with the public reference in large type; one-time `trackingToken` persisted locally for the tracking endpoint (server stores only its hash).
  - [x] Success state is reachable, token saved, and the sheet resets on close.

## FE-S4-T03 — Order tracking screen (client) — status: `done`

- **Goal:** follow the order from the one-time token; cancel while possible; confirm reception.
- **Skills:** `mobile-native` (5 s poll, no-store respected), `impeccable` (stepper, terminal states).
- **Acceptance criteria:**
  - [x] `GET /orders/{publicRef}` with `X-Tracking-Token` (header support added to `ApiClient.request`); polls every 5 s; retry disabled.
  - [x] Stepper `EN_ATTENTE → CONFIRMEE → EN_COURS → LIVREE → LIVREE_VERIFIEE` with reached/current/future styles; terminal states (`ANNULEE`, `EXPIREE`, `ECHOUEE`) render a closed state.
  - [x] Cancel while `EN_ATTENTE`/`CONFIRMEE` — 204 asserted, screen re-polls to `ANNULEE`.
  - [x] "Confirmer la réception" only from `LIVREE`; 409 stale-state conflicts surface human copy from the problem `detail`.
  - [x] Reachable from the header ("Ma commande") and directly after a successful order; empty state when this device never ordered.
  - [x] No tracking-token leak: the token rides in a header, never a query param.

## FE-S4-T04 — Vendor orders board + handover code — status: `done`

- **Goal:** vendor sees incoming/confirmed orders and drives accept → start → handover.
- **Skills:** `emil-design-eng` (status pills, disabled states), `mobile-native` (numeric code input, tap targets).
- **Acceptance criteria:**
  - [x] `GET /vendor/orders` polled every 5 s (page 0, size 20); rows show `publicRef`, status pill, offer + size, total, delivery landmark or pickup tag, proposal expiry time.
  - [x] Accept visible only in `EN_ATTENTE`, Start only in `CONFIRMEE`; 409 stale-state toasts and refreshes the list (`vendor.errorTransition`).
  - [x] 4-digit handover input (`inputMode=numeric`, digits-only, length 4) in `EN_COURS`.
  - [x] Wrong code (`PROXIGAZ-409-016`): retry copy, field cleared; lock (`PROXIGAZ-409-015`): support message; correct code → `204`, board re-polls to `LIVREE`. All three verified via CDP (`/tmp/pg-cdp-scratch/cdp-vendor-s4.mjs`, `s4-vendor-*.png`).

## FE-S4-T05 — Reviews — status: `contract-blocked`

No review endpoint in `contracts/main.yaml` yet.

## FE-S4-T02 (reopens FE-S2-T02) — Vendor map pins — status: `done`

- **Goal:** use the new `NearbyVendorDTO.latitude/longitude` to pin vendors.
- **Skills:** `animation-performance` (layer-group redraw, no map recreation), `mobile-native`.
- **Acceptance criteria:**
  - [x] Pins render for vendors with coordinates, in their own Leaflet layer group; result changes redraw pins without touching the user marker, circle or tiles.
  - [x] Vendors without coordinates simply stay in the cards (coordinates are optional in the contract).
  - [x] The "no pins" honesty note only renders when zero vendors have coordinates — verified both ways.
  - [x] Pin styling is charter-consistent (anthracite teardrop, white ring, CSS only, no per-frame animation).

**Final verification:** `cdp-client-s4.mjs` (pins, order submission, 409 retry, success, tracking
stepper, cancel) and `cdp-vendor-s4.mjs` (board, accept, start, wrong/correct handover code) —
all assertions pass. `npm run verify` green (i18n 270 keys).

---

## Defect found and fixed during verification

**`ApiClient` double-read the body on `201` responses** (`packages/api/src/client.ts`): the
`201`-empty-body check called `response.text()` (consuming the body) and then the JSON path read
it again → raw `TypeError: Body has already been consumed` → surfaced as a non-`ApiError` that
the order form's error mapper swallowed silently. `POST /orders` returns `201` **with** a body,
so this would have broken live integration. The response body is now read exactly once
(empty JSON/204/201-empty all mean "no payload"). Found via CDP: the mutation fulfilled but
neither `onSuccess` nor a visible error fired; re-verified across both apps after the fix.
