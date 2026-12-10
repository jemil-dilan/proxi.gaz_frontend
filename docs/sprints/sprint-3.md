# Sprint 3 — Vendor PWA: session, open/closed, offers

**Branch strategy:** one commit per task group on `main` (task IDs in the `Task:` footer).
**Status: `done`** — all shipped acceptance criteria verified in the browser; T04–T09 contract-blocked (see below).

Verified in headless Chrome (Chrome over CDP, 390×844 mobile viewport, throwaway profile)
against the Vite dev server on `http://localhost:5175`. As in Sprint 2, the backend returns
**401 on every API route** (see "Backend issues"), so all API traffic was verified by
intercepting `/pg-api/*` at the CDP network layer and serving contract-shaped responses from
`packages/api/src/schema.d.ts`. Outgoing request bodies were captured and asserted, so the
integration should hold once the backend security issue is fixed; a live re-run is required.

**All scripted assertions pass** (`/tmp/pg-cdp-scratch/cdp-vendor-s3.mjs`, screenshots in
`/tmp/pg-shots/s3-*.png`):

- A — Token intake: form renders, submitting a token persists it and triggers `GET /vendor/session` (`s3-token-intake.png`).
- B — Dashboard: vendor name, "Ouvert maintenant" pill, master switch on, offers sorted brand/size, prices formatted `3 250 FCFA`, available-until rendered in Douala time (`déc`), warning line for `PRICE_WITHOUT_EXCHANGE_NOT_HIGHER` (`s3-dashboard.png`).
- C — Master open/closed toggle: optimistic flip, success toast "Boutique fermée", captured body `PUT /vendor/open-status {"isOpenNow":false}` (`s3-master-off.png`).
- D — Offer availability off: switch flips, toast "Offre en pause", captured body `PUT /vendor/brands/{id}/availability {"isAvailable":false}`.
- E — Offer availability on: toast "Offre en vente", captured body `{"isAvailable":true}` with **no** `availableUntil` key (server applies end-of-day Douala).
- F — 404 on availability: optimistic state rolls back, "cette offre n'existe plus" toast, list invalidated and refetched.
- G — 403 on session: intake shows the inactive-vendor copy with "Utiliser un autre code" (`s3-inactive.png`).

`npm run verify` (typecheck + eslint + i18n 230 keys + 3 app builds) is green.

---

## FE-S3-T01 — Vendor session bootstrap — status: `done`

- **Goal:** land on the vendor PWA, enter the opaque session token, verify identity, reach the dashboard.
- **Skills:** `mobile-native` (safe-area header, 100dvh, input zoom avoided), `impeccable` (intake empty/error states).
- **Acceptance criteria:**
  - [x] Token intake form (password input, `autocomplete="one-time-code"`), i18n-ized FR/EN.
  - [x] `GET /vendor/session` with `Authorization: Bearer <token>` via the shared `ApiClient` (`vendor` realm).
  - [x] Pending → skeletons; identity → dashboard; error → human copy via `errorToMessage` (401 invalid code, 403 inactive vendor), "Utiliser un autre code" clears the token.
  - [x] Session token persisted in `localStorage` (`proxigaz.vendor.sessionToken`) and restored on reload — verified in browser.
  - [x] Dev traffic proxied through `/pg-api` (Vite proxy → `:8080`) to sidestep CORS; production talks to the API host directly.
  - [x] Sign out clears the token and returns to intake.

## FE-S3-T02 — Open/closed master toggle — status: `done`

- **Goal:** let the vendor flip the whole shop open/closed from the dashboard.
- **Skills:** `emil-design-eng` (switch press states), `animate` (thumb + colour transition, reduced-motion aware via CSS var durations).
- **Acceptance criteria:**
  - [x] `role="switch"` master toggle, labelled, in the dashboard header next to the open/closed `Pill`.
  - [x] Optimistic update on `['vendor-session']` with rollback on failure; toast on success ("Boutique ouverte" / "Boutique fermée").
  - [x] Wire body verified: `PUT /vendor/open-status {"isOpenNow":false}` then `{"isOpenNow":true}`.
  - [x] Disabled while the mutation is in flight (no double-toggle).
  - [ ] **Contract-blocked extras:** server-pushed closed state (e.g. admin forcing a shop closed) — no read model beyond `isOpenNow` in `VendorSessionIdentityDTO`; revisit when the contract grows.

## FE-S3-T03 — Offers list + availability switch — status: `done`

- **Goal:** show the vendor's sellable offers and let them pause/resume each one.
- **Skills:** `emil-design-eng`, `animate`, `impeccable` (empty/error states).
- **Acceptance criteria:**
  - [x] `GET /vendor/brands` list sorted by brand then size (server-side); `keepPreviousData` to avoid flicker on refetch.
  - [x] Row shows brand · size, both prices (`formatMoney`, XAF "1 234 FCFA"), availability state.
  - [x] Per-offer `role="switch"` with `aria-label` "«brand» «size» kg"; optimistic flip + rollback; toasts "Offre en vente" / "Offre en pause".
  - [x] Switching **on** sends `{isAvailable:true}` only — no `availableUntil` key — so the server applies end-of-day Africa/Douala (verified on the wire); the resulting deadline is displayed in Douala time via `Intl` (`formatDoualaDateTime`).
  - [x] Switching **off** sends `{isAvailable:false}`.
  - [x] 404 → "cette offre n'existe plus" toast + list invalidation (offer removed on refetch).
  - [x] `PRICE_WITHOUT_EXCHANGE_NOT_HIGHER` warning rendered inline.
  - [ ] **Contract-blocked extras:** custom `availableUntil` picker (contract allows an optional deadline; product decision pending — see `docs/backend-and-user-inputs.md`).

## FE-S3-T04…T08 — Order flow (submission, tracking, vendor orders, fallback stepper, 4-digit code, reviews) — status: `contract-blocked`

`contracts/main.yaml` defines **no order lifecycle endpoints** (no submit, no status transitions,
no vendor confirm/refuse, no delivery-code exchange, no reviews). Nothing to build against
without inventing a contract. Unblocked the moment the backend ships the order endpoints;
the models needed are listed in `docs/backend-and-user-inputs.md`.

## FE-S3-T09 — Web Push (order accepted / arriving) — status: `contract-blocked` + hardware-pending

No push-subscription endpoint and no VAPID public key in the contract. Blocked on both;
see `docs/backend-and-user-inputs.md`.

## FE-S3-T10 — Verification + docs — status: `done`

- [x] CDP scripted suite all-PASS (see top of file).
- [x] `npm run verify` green.
- [x] This document + `docs/backend-and-user-inputs.md`.

---

## Defects found and fixed during verification

1. **`ApiClient.request` crashed on 200-with-empty-JSON-body** (`packages/api/src/client.ts`): a 200 with
   `Content-Type: application/json` and an empty body threw a raw `SyntaxError` from `response.json()`,
   which landed in mutation `onError` as a non-`ApiError`. Now reads the text first and returns
   `undefined` for empty bodies. (Void mutations that answer 200 with no body are exactly what the
   open-status / availability endpoints do, so this would have broken against the real backend too.)
2. **`errorToMessage` assumed `fieldErrors` always exists** (`apps/vendor/src/lib/error.ts`,
   same defect in `apps/admin`): a non-`ApiError` thrown inside a mutation caused
   `TypeError: Cannot read properties of undefined (reading 'length')` **inside** the error handler,
   which swallowed the error toast entirely. Now guarded with `Array.isArray`.

Both were caught because the D/E success toasts never appeared; the CDP console capture showed the
page exception. Re-verified after the fix: toasts fire, states settle, wire bodies unchanged.

## Backend issues blocking live verification

- **401 on every API route** (including contract-public `nearby`/`quote`): only
  `/actuator/health|info` respond 200. All verification therefore ran against CDP-level mocks.
  Detail + everything else the frontend needs from the backend: `docs/backend-and-user-inputs.md`.
