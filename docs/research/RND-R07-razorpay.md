# RND-R07 — Razorpay: Orders, Checkout signature, webhooks, refunds, Subscriptions

- **Date:** 2026-12-10
- **Status:** DOC_VERIFIED (docs only; no sandbox calls, no account access, no dashboard settings seen)
- **Question:** What does Razorpay document for the credit-pack flow (create an order, check the payment, fulfil it from a webhook, refund), and where does `apps/api` differ from it?

## Sources (all accessed 2026-12-10)
1. Orders: Create: https://razorpay.com/docs/api/orders/create/
2. Node.js integration steps: https://razorpay.com/docs/payments/server-integration/nodejs/integration-steps/
3. Webhooks overview: https://razorpay.com/docs/webhooks/
4. Validate and test webhooks: https://razorpay.com/docs/webhooks/validate-test/
5. Webhook best practices: https://razorpay.com/docs/webhooks/best-practices/
6. Payment webhook events: https://razorpay.com/docs/webhooks/payments/
7. List of all webhook events: https://razorpay.com/docs/webhooks/all/
8. Refunds: Create normal refund: https://razorpay.com/docs/api/refunds/create-normal/
9. Subscriptions overview: https://razorpay.com/docs/payments/subscriptions/
10. Subscriptions integration guide: https://razorpay.com/docs/payments/subscriptions/integration-guide/

## What the docs confirm
**Orders API** (`POST /v1/orders`) [1]
- `amount` is an integer in the smallest currency unit. Their example: ₹299 is sent as `29900`. The minimum is INR 1.00.
- `receipt` is optional, at most 40 characters and must be unique. A duplicate receipt is rejected as "Duplicate request".
- `notes` holds at most 15 key-value pairs, each up to 256 characters.
- Order status moves `created` → `attempted` → `paid`. "No further payment requests are permitted once the order moves to the `paid` state." An order stays `paid` even after a refund.
- **"A Razorpay Order ID can be mapped to any number of payment attempts."** After a failed payment the customer can retry on the same `order_id`. An order can become `paid` only once.

**Checkout payment signature** [2]
- The signature is HMAC-SHA256 of `order_id + "|" + razorpay_payment_id`, keyed with the key secret, compared with `razorpay_signature`. The docs call this check mandatory.
- "Retrieve the `order_id` from your server. Do not use the `razorpay_order_id` returned by checkout."
- On capture: "You should deliver the products or services to your customers only after the payment is captured." Razorpay "automatically refunds all the uncaptured payments." Capture settings (auto or manual) apply only when the Orders API is used, and auto-capture is the recommended setting.
- To confirm status, webhooks are the main method. When a user-facing flow needs the answer immediately, call the Fetch Payment/Order API.

**Webhooks** [3][4][5]
- The `X-Razorpay-Signature` header carries HMAC-SHA256 over the **raw request body**, keyed with the webhook secret: "Do not parse or cast the webhook request body." After a secret rotation, retries of older events must still be checked with the old secret.
- Duplicates are expected (at-least-once delivery). Use the **`x-razorpay-event-id`** header, "unique per event", to detect them.
- Any non-2xx response counts as a failure, and so does no response within **5 s**. Razorpay retries with exponential backoff for **24 h** from event creation. If an event is still failing after 24 h, the webhook is **disabled** and an email is sent; someone must re-enable it in the Dashboard. The docs give no exact retry intervals.
- Delivery order is not guaranteed.
- Test mode and Live mode have **separate webhook URLs** (and separate API keys). Ports 80/443 only. Razorpay's webhook IPs may need allowlisting.

**Events relevant to credit packs** [6][7]
- `payment.authorized`, `payment.captured`, `payment.failed`.
- `order.paid` fires when the order becomes `paid`. "This payload includes both order and payment entities."
- `refund.created`, `refund.processed`, `refund.failed`, `refund.speed_changed`.
- `payment.dispute.created|won|lost|closed|under_review|action_required`.

**Refunds** [8]
- `POST /v1/payments/{payment_id}/refund`. `amount` is in paise; leave it out for a full refund. `notes` (≤15 pairs) and `receipt` are optional.
- Statuses: `pending` → `processed` (final) or `failed`. A normal refund is not possible for a payment older than 6 months. Normal speed takes 5–7 working days.
- `X-Refund-Idempotency` header: at least 10 characters. A request sent while the previous one is still processing returns 409.
- The docs contradict themselves on `speed` (normal vs optimum).

**Subscriptions** [9][10]
- You create a Plan, then a Subscription. Checkout takes a `subscription_id`, and the customer completes an authentication transaction. Methods: cards, UPI AutoPay, eMandate.
- The signature is HMAC-SHA256 of `razorpay_payment_id + "|" + subscription_id`, with the server-stored subscription id and the key secret.
- Events: `subscription.authenticated|activated|charged|completed|updated|pending|halted|cancelled|paused|resumed`.

## Constraints
- A live account needs Razorpay KYC/activation. That is not covered here and nothing was applied for.
- Test keys move no money. Live keys and a live webhook secret are separate secrets.
- The webhook endpoint must reply 2xx within 5 s. Otherwise duplicate deliveries pile up, and after 24 h the webhook is disabled.

## Gap vs current code
Files read: `apps/api/src/services/payments/{gateway,purchases}.ts`, `apps/api/src/routes/payments.routes.ts`, `apps/api/src/app.ts`, `apps/api/src/models/PaymentOrder.ts`. No code was edited.

| # | Finding | Severity |
|---|---|---|
| G1 | **A failed attempt followed by a successful retry gives no credits.** The `payment.failed` handler sets `PaymentOrder.status='failed'`. `fulfilPayment` only flips orders in `status ∈ {created, paid}`. When the customer retries on the same order (allowed by [1]), the later `payment.captured` (and `/payments/confirm`) matches nothing, takes the `alreadyFulfilled: true, creditsAdded: 0` branch and returns success. The brand is charged and gets no credits. Fix: treat a payment failure as an attempt-level event (log it and leave the order fulfillable), or add `failed` to the fulfillable states. | **High** |
| G2 | Idempotency is keyed on `razorpayOrderId` plus the status guard. `x-razorpay-event-id` is never read or stored. This is safe for the credit-pack fulfilment flip. It is not enough once refund, dispute or `subscription.charged` handling arrives (several events per order or subscription). Add a `WebhookEvent` collection with a unique `eventId`. | Medium |
| G3 | Only `payment.captured` and `payment.failed` are handled. Nothing handles `order.paid`, `refund.*` or `payment.dispute.*`: a refund issued from the Dashboard does not claw back credits, and the `CreditWallet` `refund` type is never written by payments. Nothing handles `subscription.*`. | Medium |
| G4 | `/payments/confirm` fulfils on the signature alone. A valid signature means checkout succeeded, but the docs say to deliver only after **capture**. If auto-capture is not on in the Dashboard, the payment can be auto-refunded while the credits stay. Fix: make auto-capture a documented go-live setting, or fetch the payment and check `status==='captured'` before fulfilling. | Medium |
| G5 | Subscriptions are one-off Orders. No Razorpay Plan or Subscription is created, there is no recurring charge, and there is no `subscription.*` handling. `purchases.ts` refers to a "renewal job", but grep finds `renewsAt` only in the model and in `purchases.ts`, so no renewal job exists. | Medium (product) |
| G6 | Neither path checks that the webhook's `entity.amount` and `currency` match `PaymentOrder.amountPaise` and `INR`. Razorpay ties the amount to the order, so this is defence in depth. | Low |
| G7 | Raw body: **OK.** `express.json({ verify })` stores `buf.toString('utf8')` for `/api/payments/webhook` only, the HMAC runs over those bytes, and the comparison is constant-time. Two edge cases: a non-JSON content type leaves `rawBody=''` (returns 400, and the webhook is disabled after 24 h); and the old-secret fallback during rotation is not supported. | Low |
| G8 | `/payments/confirm` takes `razorpayOrderId` from the client. The HMAC prevents forgery and the route checks ownership. The docs still recommend the server-side order id: send `paymentOrderId` and look up the stored `razorpayOrderId`. | Low |
| G9 | `receipt = credits-${packId}-${Date.now()}`. That fits within 40 characters only while pack ids stay at 18 characters or fewer, and is unique only to the millisecond. A pre-generated ObjectId would be safer. | Low |
| G10 | The webhook replies after the whole Mongo transaction and invoice issuance finish. Under load this can pass 5 s and trigger redelivery. Fulfilment is idempotent, so this is harmless today. | Low |
| G11 | `PaymentOrder.status='paid'` is never set. That is fine, but the enum value is unused. | Info |

## Risks
- G1 means real money is lost for brands whose first UPI or card attempt fails. That is common in India.
- If the webhook is disabled after 24 h of failures (for example a bad deploy), automatic fulfilment stops silently until someone re-enables it in the Dashboard.

## Recommendation
1. Fix G1 before live payments and add a test: payment.failed → payment.captured on the same order → credits granted once.
2. Add an event-id dedupe store (G2), then handle `refund.processed` (claw back credits, `refund` ledger row) and `payment.dispute.*`. Credit packs need no `order.paid` handler.
3. Go-live checklist: auto-capture on, separate test and live webhook URLs and secrets, monitor the alert email.
4. Decide separately between Razorpay Subscriptions and "monthly pack" orders. Subscriptions need Plans, the `payment_id|subscription_id` signature and `subscription.charged` handling.

## Impact on code/backlog
New backlog items: G1 (P0, Sprint 5 fix), G2+G3 (P1), G4 (go-live config or code), G5 (product decision), G6–G10 (hardening).
