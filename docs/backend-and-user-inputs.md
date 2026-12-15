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

## 2. ✅ Order lifecycle — SHIPPED, one gap left

The order endpoints landed in `contracts/main.yaml` (`POST /orders`, `GET /orders/{publicRef}`
with `X-Tracking-Token`, cancel, reception, `GET /vendor/orders` + accept/start/handover) and the
frontend is built against them (see `docs/sprints/sprint-3.md` addendum). Remaining:

- **4-digit handover code gap:** the client is supposed to *show* the code to the vendor, but no
  response carries it — `OrderCreatedDTO` has `publicRef` + `trackingToken` only and
  `TrackingOrderDTO` explicitly excludes the code. Needed: return the code at creation (or expose
  it in the tracking payload).
- **`PROXIGAZ-409-016` "attempts left":** confirm the channel (problem `detail` text vs
  `errors[]`) — the vendor UI currently shows a generic retry message rather than a live counter.
- **Reviews** (`POST /orders/{id}/review` or equivalent) still don't exist — FE-S3-T08 blocked.
  Decide rating scale (1–5 stars?) and one-review-per-order.

## 3. Blocking: Web Push (FE-S3-T09 / notifications)

- `POST /push/subscriptions` (store the `PushSubscription` JSON per device) + `DELETE` for unsubscribe — not in the contract.
- The **VAPID public key** (env var or `/.well-known/*`), needed before any `pushManager.subscribe` call.
- Which events push (order confirmed, rider arriving, code change?) and whether payload is encrypted data or a badge-only ping (we fetch on receipt).

## 4. Data needed for live testing (QA + demo)

- One **active vendor** seeded with: name, position in Douala, brands (6 kg / 12.5 kg), prices, and a **session token we can type into the vendor intake form** — plus how a vendor obtains/rotates that token in production (SMS? back-office generated?).
- At least two vendors near a Douala coordinate so nearby/quote/map have pins, with `isOpenNow` exercising both states.
- A client account if any endpoint ever becomes authenticated (currently the client PWA is fully anonymous).

## 5. Contract gaps / decisions (non-blocking but shape the UI)

- **Currency**: everything is XAF with no decimals in the mocks. Confirm XAF-only for MVP so `formatMoney` stays as-is.
- **Availability deadline**: we send `{isAvailable:true}` with no `availableUntil` (server applies end-of-day Africa/Douala). Confirm that is the intended UX, or whether vendors must be able to pick a custom deadline (would need a picker + validation rules: min/max horizon, timezone).
- **Vendor identity fields**: `VendorSessionIdentityDTO` currently carries `vendorId`, `name?`, `isActive?`, `isOpenNow?`. If the dashboard will show more (address, rating, pending-order count badge), the DTO needs them.
- **Pagination**: `GET /vendor/orders` paginates (page/size, 0-based) — done. Do any client-side lists paginate later (order history)? If yes, same page/size shape please.
- **Rate limiting**: 429s observed shape is a plain problem — confirm `Retry-After` seconds will be set so we can show "réessayez dans X s".

## 6. Environment / ops

- Production API base URL(s) per app (we default to `http://localhost:8080` outside dev today).
- Is auth for **admin** (Sprint 1 login) the same 401 problem? Admin login flow works against mocks only for the same reason.
- Static hosting expectations for the three PWAs (service worker scope, API same-origin behind a proxy in prod, or CORS?).
