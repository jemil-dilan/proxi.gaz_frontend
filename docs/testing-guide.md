# ProxiGaz staging test guide

Manual test plan for the deployed staging deployment (client `/`, vendor
`/vendor/`, admin `/admin/`), covering everything implemented through Sprint 4.

---

## 0. Before you start

**You need from the backend team:**

| Need | Why |
| --- | --- |
| Staging API URL answering `/actuator/health` | the apps call it directly (`VITE_API_BASE_URL`) |
| CORS configured for the Vercel origin | otherwise every call fails at preflight (§5.1) |
| 1 active vendor seeded **in Douala** with brands (6 kg, 12.5 kg) + prices | nearby/quote/order tests |
| A **vendor session token** (from `POST /admin/vendors/{id}/session`) | vendor login |
| Admin credentials (`POST /admin/auth/login`) | admin tests |
| A second vendor if possible | testing "other vendors" in the nearby list |

**Browser setup:** Chrome (desktop) + one Android or iOS phone if available.
Open a **normal window and a private window** (two independent `localStorage`
islands: client + vendor side by side).

**State reset between runs** — clear in DevTools → Application → Local Storage:

| Key | App | Effect |
| --- | --- | --- |
| `proxigaz.client.position` | client | forgets location → location gate returns |
| `proxigaz.client.lastOrder` | client | forgets the tracking token → tracking shows "no order" |
| `proxigaz.vendor.sessionToken` | vendor | vendor logged out → token intake |

> **If the backend still returns 401 on everything** (known issue), you will
> see the apps' *error states*, not crashes. That is a correct frontend
> behaviour — log it as a backend bug, not a frontend one (§5.1).

Conventions: ✅ expected result · ⚠️ needs backend data/fix · each check has an
ID for bug reports.

---

## 1. Client PWA — `https://<project>.vercel.app/`

### 1.1 Location gate (C-01…C-07)

| ID | Step | Expected |
| --- | --- | --- |
| C-01 | Open `/` in a fresh profile (clear `proxigaz.client.position`) | Location gate: intro copy, "Use my location", 6 city presets, "Choisir sur la carte" |
| C-02 | Tap "Utiliser ma position" → **allow** | Locating spinner, then the nearby screen with your real position in the header chip |
| C-03 | Fresh profile → deny geolocation | Denied copy + the fallbacks remain usable; a warning pill shows |
| C-04 | Tap the **Douala** preset | Nearby list loads centred on Douala; chip says a non-GPS source |
| C-05 | Reload the page | Position restored from localStorage — **no gate again** |
| C-06 | Header chip → "Changer de position" | Full-screen map in picking mode with a tap hint |
| C-07 | Tap a point on the map, then Cancel and redo and confirm | Cancel returns without moving; a tap sets the new position and exits picking |

### 1.2 Nearby search (C-08…C-13) ⚠️ needs seeded vendors

| ID | Step | Expected |
| --- | --- | --- |
| C-08 | With a Douala position, view the list | Vendor cards: name, open pill, distance ("450 m", "1,2 km" French format), per-offer prices "3 250 FCFA", delivery footer |
| C-09 | Switch to **Carte** | Map with your marker + radius circle + **a pin per vendor with coordinates**; the "vendors listed below" note must be **absent** when pins exist |
| C-10 | Top-3 cards under the map | Same cards as list view; tapping an offer opens the quote sheet |
| C-11 | Type "Sosu" in the brand filter | Query re-runs (`?brand=Sosu`); results narrow; empty state if none |
| C-12 | Size filter → 12.5 | Only 12.5 kg offers remain |
| C-13 | Clear both filters | Full list returns; result count + radius line above the list |

### 1.3 Quote sheet (C-14…C-17) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| C-14 | Tap an offer price on a card | Sheet slides up: offer + vendor header, two toggles, price block with unit price, delivery fee, **total** |
| C-15 | Toggle "Bouteille vide à échanger" off | Prices re-quote instantly (higher: no deposit); label switches to "sans échange" |
| C-16 | Toggle "Retrait sur place" off | Delivery fee appears (or "Gratuit" at 0); total updates |
| C-17 | Tap "Commander" | Order form opens (does not close the sheet) |

### 1.4 Order submission (C-18…C-24) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| C-18 | Submit with empty phone | Browser blocks; no request sent |
| C-19 | Phone `+237 690 00 00 00`, keep **Retrait sur place ON** | No landmark field visible; submit → success screen |
| C-20 | Success screen | Large mono **public reference** (e.g. `P9Q4W7C2`), copy "gardez cette référence"; `proxigaz.client.lastOrder` now exists |
| C-21 | Toggle **Retrait OFF** in the quote step first | Landmark field appears (required); body carries `clientLandmark` + `clientLocation` |
| C-22 | Have the backend change the price, then submit | **409 + notice "Le prix vient de changer"**; sheet shows the fresh total; resubmit sends the **new** `quotedTotal` |
| C-23 | Submit while the vendor offer was deleted | 404 → "Cette offre n'est plus disponible" |
| C-24 | Place a 3rd active order from the same phone | 409 → "La commande n'a pas pu être créée…" (max 2 active orders rule) |

### 1.5 Tracking (C-25…C-29) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| C-25 | Right after an order, tap "Ma commande" (success screen or header) | Tracking screen: reference, vendor name (once accepted), sizes/prices, status pill **En attente du vendeur** |
| C-26 | Wait ~10 s while the vendor accepts (see V-2x) | Stepper advances to **Confirmée** without a manual reload (5 s poll) |
| C-27 | While `EN_ATTENTE`/`CONFIRMEE` | "Annuler la commande" visible; tap → status becomes **Annulée**, buttons disappear |
| C-28 | Order delivered (`LIVREE`) | "Confirmer la réception" appears; tap → **Terminée. Merci !** (verified) |
| C-29 | Clear `proxigaz.client.lastOrder` → "Ma commande" | Honest empty state "Aucune commande à suivre" |
| C-30 | Stop the backend / break the URL | Poll errors render the retry error state, not a crash |

---

## 2. Vendor PWA — `https://<project>.vercel.app/vendor/`

### 2.1 Session (V-01…V-05) ⚠️ needs a session token

| ID | Step | Expected |
| --- | --- | --- |
| V-01 | Open `/vendor/` fresh | Token intake form, password-style input |
| V-02 | Paste an **invalid** token → Vérifier | "Code invalide ou expiré. Demandez un nouveau code." + "Utiliser un autre code" |
| V-03 | Paste the token of an **inactive** vendor | "Vendor inactive" copy, signed out state |
| V-04 | Paste a valid token | Dashboard: vendor name, open pill "Ouvert maintenant", master toggle, offers list |
| V-05 | Reload | Still signed in (token persisted); "Déconnexion" returns to intake |

### 2.2 Open / closed (V-06…V-08)

| ID | Step | Expected |
| --- | --- | --- |
| V-06 | Flip the master toggle | Switch + pill flip instantly; toast "Boutique fermée"/"ouverte"; `PUT /vendor/open-status {"isOpenNow":false}` in the network tab |
| V-07 | With the shop closed, check the **client** nearby list | ⚠️ the vendor disappears from results (server-side filter) |
| V-08 | Flip back ON | Optimistic state kept; on failure it rolls back and an error toast appears |

### 2.3 Offers availability (V-09…V-12) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| V-09 | Flip an offer switch OFF | Row shows "En pause" pill; toast "Offre en pause"; body `{"isAvailable":false}` |
| V-10 | Flip another ON | Toast "Offre en vente"; deadline line appears with today **23 h 00** Douala time; body has `{"isAvailable":true}` only (no `availableUntil`) |
| V-11 | Warning row (`PRICE_WITHOUT_EXCHANGE_NOT_HIGHER`) | Amber inline warning under the prices |
| V-12 | Delete the offer in the back-office, then flip it | "Cette offre n'existe plus" toast; list refreshes without the row |

### 2.4 Orders board (V-13…V-19) ⚠️ needs an order placed from the client

Run client §1.4 in another window first.

| ID | Step | Expected |
| --- | --- | --- |
| V-13 | Vendor dashboard, orders section | The new order appears within ~5 s: reference, "Sosucam · 6 kg — 3 750 FCFA", delivery landmark **or** "Retrait sur place", pill **À confirmer**, expiry time |
| V-14 | Tap **Accepter** | Toast "Commande acceptée"; pill → **Confirmée**; button becomes **Démarrer** |
| V-15 | Client side (C-25/26) | Client stepper shows Confirmée and the vendor name |
| V-16 | Tap **Démarrer** | Pill → **En cours**; handover code field appears |
| V-17 | Enter a **wrong** 4-digit code → Valider | "Code incorrect…", field cleared; backend counts the attempt (3 max) |
| V-18 | 3 wrong codes | "Code bloqué après 3 tentatives. Contactez le support ProxiGaz." (`PROXIGAZ-409-015`) |
| V-19 | Enter the **correct** code | Pill → **Livrée**; client (C-28) unlocks "Confirmer la réception" |

> ⚠️ **Known contract gap:** the client never receives the 4-digit code (no
> DTO carries it — `docs/backend-and-user-inputs.md` §2). For V-19, read the
> code from the backend DB/logs, or skip until the backend exposes it.

---

## 3. Admin — `https://<project>.vercel.app/admin/`

### 3.1 Auth (A-01…A-02) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| A-01 | Login with wrong credentials | Human error copy, no crash |
| A-02 | Login with admin credentials | Vendors list loads; session persisted across reload |

### 3.2 Vendors (A-03…A-07) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| A-03 | Vendors list | Search by name, filters (Tous/Actifs/Inactifs), sorts (name ↑↓, newest) |
| A-04 | Create a vendor (valid data) | Appears in the list; a session token is generated once |
| A-05 | Toggle a vendor's status | Active/inactive flips; an inactive vendor's session stops working (V-03) |
| A-06 | Rotate a vendor's session | New token shown once; the old token stops working |
| A-07 | Revoke a vendor session | Vendor app gets 401 → "Code invalide" |

### 3.3 Brands & vendor offers (A-08…A-11) ⚠️

| ID | Step | Expected |
| --- | --- | --- |
| A-08 | Brands list | Reference catalogue renders; create/edit works |
| A-09 | Add a brand+size to a vendor with prices | Appears in the vendor's offers and in nearby results |
| A-10 | Create the same brand+size twice for a vendor | 409 duplicate → "Cette marque existe déjà" copy |
| A-11 | Edit prices | Client quote reflects the new price on next quote (no stale cache) |

---

## 4. Cross-cutting (X-01…X-05)

| ID | Step | Expected |
| --- | --- | --- |
| X-01 | Toggle language FR ↔ EN (client + vendor) | All strings switch; dates/prices reformat ("1 234 FCFA", "23 h 00") |
| X-02 | Client: install the PWA (mobile Chrome/Safari → Add to home screen) | Installs with correct icon/name; opens standalone; deep state preserved |
| X-03 | DevTools → Network → Offline, then reload the client | Service worker serves the shell; API data areas show error states |
| X-04 | System → reduce motion, replay toggles/sheets | Transitions collapse to near-instant; nothing breaks |
| X-05 | Rapid-fire: double-tap any switch/action button | No double submission (buttons disable while in flight) |

---

## 5. When something fails

### 5.1 Distinguish a frontend bug from a backend gap

| Symptom | Meaning |
| --- | --- |
| Every request red in the console with a **CORS/preflight** error | Backend CORS not set for the Vercel origin (§ above) |
| Every request returns **401**, even `nearby` | Known backend security bug — frontend error states are correct |
| 500s from the API | Backend bug; attach the `correlationId` from the error response |
| Wrong layout/text/behaviour with a 2xx API | **Frontend bug** |

### 5.2 Bug report template

```
ID: <C-19 / V-17 / …>
Surface: client | vendor | admin
Build: <Vercel deployment URL + date>
Steps: …
Expected: …
Actual: …
Console: (screenshot; include the failing request URL + status + correlationId)
localStorage: relevant keys (never paste the vendor session token)
```
