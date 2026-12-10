# What the frontend needs from the backend (and from you)

Everything below blocks or de-risks frontend work. Ordered by impact.

## 1. Blocking: 401 on every API route

The backend answers **401 on all API routes**, including the ones the OpenAPI contract marks
`security: []` (`GET /vendors/nearby`, `GET /vendors/{id}/quote`). Only `/actuator/health|info`
respond 200. Symptoms observed from the browser: no CORS preflight success either, which is why
all frontend verification runs against network-layer mocks.

**Needed:** security config so that

- contract-public endpoints are actually anonymous;
- CORS allows the dev origins (`http://localhost:5174` client, `:5175` vendor, `:5176` admin)
  with `GET/POST/PUT/PATCH/OPTIONS` and the headers we send (`Authorization`, `Content-Type`);
- a 401 returns `application/problem+json` (RFC 7807) so `ApiError` can surface `code`.

Until then, every integration claim is "wire-shape verified against mocks", not live-verified.

## 2. Blocking: order lifecycle endpoints (Sprint 4 — FE-S4-T01..T08)

`contracts/main.yaml` has **no order endpoints at all**. To build submission, tracking, the
vendor order dashboard, the fallback stepper, the 4-digit handover code and reviews, we need the
endpoints **and** their DTOs in `main.yaml` (we codegen types from it). Minimum surface:

| Endpoint (proposed)                         | Purpose                              |
| ------------------------------------------- | ------------------------------------ |
| `POST /orders`                              | client submits the quote             |
| `GET /orders/{id}` (+ status poll or SSE/WS)| tracking screen                      |
| `GET /client/orders` / `GET /vendor/orders` | history + vendor dashboard list      |
| `POST /vendor/orders/{id}/confirm|refuse`   | vendor accepts / refuses             |
| `POST /vendor/orders/{id}/ready`            | bottle ready for pickup/delivery     |
| `POST /orders/{id}/handover` (code in body) | 4-digit code validates the exchange  |
| `POST /orders/{id}/review`                  | rating + comment                     |

Decisions we need alongside the endpoints:

- **State machine**: the exact allowed transitions (e.g. `PENDING → CONFIRMED → READY → HANDED_OVER → REVIEWED`, plus `REFUSED`/`EXPIRED` from where?).
- **Who may transition what** (client? vendor? system timeout?).
- **Order status enum values** — the tracking UI, stepper and vendor board will hard-code them.
- **4-digit code**: generated server-side at which transition? Returned to whom (client only)? Retry/expiry rules?
- **Fallback stepper**: what exactly triggers "vendor not responding" (timeout duration?) and what the client may do then (re-route to another vendor? cancel?).
- **Reviews**: one per order? rating scale (the kit mock shows stars — 1–5?), comment optional?

## 3. Blocking: Web Push (FE-S3-T09 / notifications)

- `POST /push/subscriptions` (store the `PushSubscription` JSON per device) + `DELETE` for unsubscribe — not in the contract.
- The **VAPID public key** (env var or `/.well-known/*`), needed before any `pushManager.subscribe` call.
- Which events push (order confirmed, rider arriving, code change?) and whether payload is encrypted data or a badge-only ping (we fetch on receipt).

## 4. Data needed for live testing (QA + demo)

- One **active vendor** seeded with: name, position in Douala, brands (6 kg / 12.5 kg), prices, and a **session token we can type into the vendor intake form** — plus how a vendor obtains/rotates that token in production (SMS? back-office generated?).
- At least two vendors near a Douala coordinate so nearby/quote/map have pins, with `isOpenNow` exercising both states.
- A client account if any endpoint ever becomes authenticated (currently the client PWA is fully anonymous).

## 5. Contract gaps / decisions (non-blocking but shape the UI)

- **`NearbyVendorDTO` has no lat/lng** — vendor map pins are impossible without them. Either add `latitude`/`longitude` to the DTO or give us a separate `GET /vendors/{id}/location`; until then the map shows an honest "no pins" note.
- **Currency**: everything is XAF with no decimals in the mocks. Confirm XAF-only for MVP so `formatMoney` stays as-is.
- **Availability deadline**: we send `{isAvailable:true}` with no `availableUntil` (server applies end-of-day Africa/Douala). Confirm that is the intended UX, or whether vendors must be able to pick a custom deadline (would need a picker + validation rules: min/max horizon, timezone).
- **Vendor identity fields**: `VendorSessionIdentityDTO` currently carries `vendorId`, `name?`, `isActive?`, `isOpenNow?`. If the dashboard will show more (address, rating, pending-order count badge), the DTO needs them.
- **Pagination**: do any list endpoints we consume paginate (`GET /vendor/orders`, history)? If yes, cursor or page-number, and default page size.
- **Rate limiting**: 429s observed shape is a plain problem — confirm `Retry-After` seconds will be set so we can show "réessayez dans X s".

## 6. Environment / ops

- Production API base URL(s) per app (we default to `http://localhost:8080` outside dev today).
- Is auth for **admin** (Sprint 1 login) the same 401 problem? Admin login flow works against mocks only for the same reason.
- Static hosting expectations for the three PWAs (service worker scope, API same-origin behind a proxy in prod, or CORS?).
