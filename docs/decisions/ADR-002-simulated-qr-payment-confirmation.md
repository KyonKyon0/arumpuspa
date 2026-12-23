# ADR-002: Simulated QR Payment Confirmation Flow (Post-Approval, No Real Payment Gateway)

## Status
Proposed (Direction approved by user/Hakim on 2026-12-23; pending backend implementation & team sync)

## Date
2026-12-23

## Owner
Hakim (`D1` — Frontend Core, Public Order & Financial UX)

## Context
Arumpuspa intentionally excludes real payment gateways (Midtrans/Xendit) from MVP (`docs/03-scope.md` — *Won't-Have*) because micro custom-bouquet sellers operate one-man-show with limited stock and craft capacity: accepting automatic payment **before** seller approval creates refund risk when flowers/wrapping are out of stock or slots are full.

At the same time, judges and buyers benefit from a complete, verifiable end-to-end payment demo loop after the seller approves an order — without handling real money, real bank accounts, or fragile third-party gateway webhooks.

## Decision
Add a **Simulated QR Payment Confirmation** flow that activates **only after** seller HITL approval (`orders.status === 'CONFIRMED'`):

```mermaid
sequenceDiagram
    actor Buyer as Pembeli
    actor Seller as Penjual (/admin)
    participant API as Hono Backend
    participant DB as Turso DB
    participant Mail as Resend + PDF (qrcode)

    Seller->>API: POST /api/orders/:id/approve
    API->>DB: Atomic TX: CONFIRMED, deduct stock, lock slot, write REVENUE & COGS_HPP (payment_status = UNPAID)
    API->>API: Sign HMAC token (orderCode + orderId + storeId)
    API->>Mail: Generate Nota PDF + QR (/bayar/:orderCode?token=...) & send email
    Mail-->>Buyer: Email berisi Nota PDF + QR + tombol "Bayar Sekarang"
    Buyer->>API: Open /bayar/:orderCode?token=... -> GET /api/public/orders/:orderCode/payment
    API-->>Buyer: Detail order, total final, QR, label "Simulasi Pembayaran (Demo)"
    Buyer->>API: Click "Simulasi Konfirmasi Sudah Bayar" -> POST /api/public/orders/:orderCode/confirm-payment
    API->>DB: Verify HMAC + idempotent UPDATE orders SET payment_status = 'PAID' (NO duplicate ledger write!)
    Seller->>API: View /admin/ledger -> Badge otomatis berubah Belum Bayar -> Lunas
```

### 1. Security & Integrity Rules (Mandatory)
1. **No guessable payment updates:** Never allow marking an order `PAID` using `orderCode` alone. Always require a server-signed **HMAC-SHA256 token** (`PAYMENT_TOKEN_SECRET`, or derived from `JWT_SECRET` with a separate domain prefix e.g. `arumpuspa-payment:`) verified with constant-time comparison (`crypto.timingSafeEqual`).
2. **State guard & idempotency:**
   - Reject with `409 Conflict` if `orders.status !== 'CONFIRMED' && orders.status !== 'IN_PRODUCTION' && orders.status !== 'COMPLETED'`.
   - If `orders.payment_status === 'PAID'` already, return `200 OK` with `{ paymentStatus: 'PAID', alreadyPaid: true }` (safe on double-click / QR rescan).
3. **Zero duplicate ledger entries:** `REVENUE` and `COGS_HPP` are **already** written during `POST /api/orders/:id/approve`. Confirming payment **ONLY** updates `orders.payment_status` to `'PAID'` (and `updated_at`). Do **not** insert another `ledger_entries` row.
4. **No schema migration required:** Existing `orders.payment_status` already supports `'UNPAID' | 'DP' | 'PAID'`.
5. **Honest demo labeling (Competition Compliance):** Clearly label the page, QR section, and PDF note as **`Simulasi Pembayaran (Demo)`** — never claim real QRIS/bank verification and never embed real personal bank account numbers.

### 2. New API Contracts (Proposed for `shared/schemas.ts` & `server/routes/publicPayment.ts`)

#### A. `GET /api/public/orders/:orderCode/payment?token=<hmac>`
Returns read-only order summary for `/bayar/:orderCode` (no auth JWT required; secured by `?token=`):
```json
{
  "orderCode": "ARP-20261223-01",
  "storeName": "Arumpuspa",
  "customerName": "Rani (Sintetis)",
  "pickupDatetime": "2026-12-24T10:00:00+07:00",
  "totalPrice": 75000,
  "status": "CONFIRMED",
  "paymentStatus": "UNPAID",
  "paymentUrl": "https://<origin>/bayar/ARP-20261223-01?token=<hmac>",
  "isDemoSimulation": true
}
```
Errors:
- `401` / `403` — invalid or missing token.
- `404` — order not found.

#### B. `POST /api/public/orders/:orderCode/confirm-payment`
Request body:
```json
{
  "token": "<hmac>"
}
```
Response (`200 OK`):
```json
{
  "orderCode": "ARP-20261223-01",
  "paymentStatus": "PAID",
  "alreadyPaid": false,
  "paidAt": "2026-12-23T14:20:00.000Z"
}
```
Errors:
- `401` / `403` — invalid or missing token.
- `404` — order not found.
- `409` — order not yet approved/confirmed.

*(Optional helper for seller fallback in `/admin/approvals` & `/admin/ledger`)*: include `paymentUrl` in `ApproveOrderResponse` (or `OrderDTO` / `GET /api/orders/:id`) so sellers can copy/open the simulation payment link even if Resend email delivery fails or is in sandbox mode.

### 3. QR Code & Email / PDF Integration
- **Encoded URL:** `${APP_BASE_URL}/bayar/${encodeURIComponent(orderCode)}?token=${encodeURIComponent(token)}`
- **Recommended library:** `qrcode` (`QRCode.toDataURL(paymentUrl)` for email/UI or `QRCode.toBuffer(paymentUrl)` for `pdfkit` PDF embedding).
- **Email (`server/services/mailer.ts`):** Include both the scannable QR image and a clickable **"Bayar Sekarang (Simulasi)"** button/link so buyers on desktop or mobile can open `/bayar/:orderCode` easily.
- **Nota PDF (`server/services/pdfInvoice.ts`):** Optionally render the QR alongside `"Simulasi Pembayaran Demo — scan untuk konfirmasi lunas"`.
- **Fallback for sandbox Resend:** Always display a **"Salin Link Bayar"** action on `UNPAID` orders in `/admin/approvals` (`PostApprovalBanner`) and `/admin/ledger` (`LedgerEntriesTable`) so judges can test the flow even without custom email domain verification.

### 4. Team Ownership Split (No File Overlap)
- **Hakim (`D1`):**
  - Build public route `/bayar/:orderCode` (`PublicPaymentPage.tsx`, Soft Garden + Glassmorphism, badge *Simulasi Pembayaran (Demo)*, QR display, **Simulasi Konfirmasi Sudah Bayar** button, *Lunas* confirmation view) + mock handlers in `src/api/mocks/index.ts`.
  - Add optional **"Link Bayar"** action on `UNPAID` rows in `LedgerEntriesTable.tsx` / `LedgerPage.tsx`.
- **Oscar (`D3`):**
  - Add HMAC token helper (e.g. `server/services/paymentToken.ts`), Zod schemas in `shared/schemas.ts`, and public endpoints `GET /api/public/orders/:orderCode/payment` + `POST /api/public/orders/:orderCode/confirm-payment` (rate-limited via `rateLimit.ts`).
  - Keep `orders.payment_status` as single source of truth; do not write duplicate ledger entries.
- **Ridho (`D4`):**
  - Return `paymentUrl` from `POST /api/orders/:id/approve` (and include in email + PDF).
  - Embed QR code via `qrcode` inside `server/services/mailer.ts` and `server/services/pdfInvoice.ts`.
- **Hana (`D2`):**
  - Show optional **"Salin Link Bayar"** button inside `PostApprovalBanner.tsx` when `paymentUrl` is returned and `paymentStatus === 'UNPAID'`.

## Alternatives Considered

### Real Payment Gateway (Midtrans / Xendit Sandbox)
- Pros: Mirrors production gateway webhooks.
- Cons: Extra merchant onboarding, webhook tunneling/signature setup, higher risk of failure during live demo, and explicitly `Won't-Have` in `docs/03-scope.md`.
- Rejected for MVP (remains on post-competition roadmap).

### Direct unauthenticated `orderCode` payment confirmation (no HMAC)
- Pros: Slightly simpler backend code.
- Cons: Any visitor guessing `ARP-20261223-01` could mark orders `PAID`.
- Rejected due to trivial authorization bypass.

## Consequences
- Preserves Arumpuspa's core **verify-first-then-pay** UMKM workflow (zero stock/slot loss or refund headaches).
- Gives judges a memorable, tangible loop: **Approve → Email + QR → Scan/Confirm → Admin Ledger turns `Lunas`**.
- Reuses existing `orders.payment_status` column and existing `LedgerPage.tsx` `Semua / Lunas / DP / Belum Bayar` filter built in `P6-D1-2`.
- Adds one lightweight dependency (`qrcode` + `@types/qrcode`) on the backend.
- Must keep **`Simulasi Pembayaran (Demo)`** disclosure visible so evaluators never confuse it with real QRIS or bank settlement.
