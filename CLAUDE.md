# CLAUDE.md — Creefi AI Brain File
## GrindX Technologies PVT LTD

> **This file is the single source of truth for Claude Code.**
> Read every section before writing any code, creating any file, or running any command.
> Re-read the relevant section before every task. Never assume — always verify here first.

---

## 0. WHO YOU ARE & WHAT YOU'RE BUILDING

You are the **lead engineer** for Creefi — a creator-brand marketplace built by GrindX Technologies
Pvt. Ltd., West Bengal, India. You are building a **production-ready system**, not a prototype. Every
line of code you write will handle real brand budgets and real creators' personal data.

**Creefi is:** a marketplace that lists creators by follower **tier** (nano → mega) and **category**
(food, fashion, tech, etc.), lets brands send proposals to creators using paid credits, and only lets
a creator's contact details reach a brand when the **creator** decides to share them. It is not a
booking engine and it does not take a cut of completed deals — the business model is the proposal
credit, spent before any contact exists.

**Competitors:** Qoruz and Kofluence (enterprise-priced, ₹3–5L+ budgets), Winkl/GetCollab (cheaper DIY,
still manual). Creefi's edge is nano/micro creator discovery, confidentiality-by-default, and a pricing
floor small Tier-2/3 brands can actually afford.

**Read `creefi-prd.pdf` in this same project folder before starting Sprint 1.** This file (CLAUDE.md)
is the engineering rulebook; the PRD is the product spec. They must never contradict each other — if
you find a conflict, stop and flag it rather than guessing which one wins.

---

## 1. ABSOLUTE RULES — NEVER VIOLATE

```
1.  STACK IS FINAL. Next.js — latest stable release (App Router; ADR-0005) + Node.js/Express +
    TypeScript + MongoDB (Mongoose; ADR-0001).
    No PostgreSQL. No Supabase. No Prisma. No SQLite. No MySQL. No exceptions.

2.  BUILD IN SPRINT ORDER. Sprint 1 → 2 → ... → 8 (Section 8). Never start Sprint N+1
    until Sprint N is complete, tested, and deployed to staging.

3.  THE CONFIDENTIALITY RULE IS ABOVE EVERY OTHER RULE IN THIS FILE.
    A creator's phone, email, exact social handle, and payout details are NEVER present in any
    API response to a brand-role caller unless a ContactReveal document exists with
    status: "granted" for that exact (creatorId, brandId) pair (ADR-0004). See Section 2 in full before
    touching any creator-facing serializer, controller, or GraphQL/REST resolver.

4.  NO PER-TRANSACTION COMMISSION LOGIC. Do not build any feature that takes a percentage of a
    completed deal's value automatically. Revenue is captured ONLY at: proposal send (1 credit),
    subscription billing, featured placement purchase, verification badge fee, optional escrow
    convenience fee (explicitly opt-in), and managed-campaign fee. If you find yourself writing
    "commission % on deal.amount" outside the optional escrow flow, stop — that's the wrong model.

5.  MONGODB ONLY. All data in MongoDB Atlas. Mongoose v8. Every schema must have indexes
    defined explicitly in the schema file — never rely on auto-indexing of _id alone.

6.  ZOD EVERYWHERE. Every Express route body, query param, and URL param is validated with Zod
    before any processing. Return 400 with field-level errors on invalid input. Never pass
    unvalidated data to a service or model method.

7.  TYPESCRIPT STRICT MODE. tsconfig.json must have "strict": true. No `any` without an
    explicit `// eslint-disable-next-line` comment explaining why it's unavoidable.

8.  RBAC AT THE API LAYER, NOT JUST THE UI. Every protected route has an explicit middleware
    check for role (brand / creator / admin). Hiding a button in the frontend is never
    sufficient — assume every endpoint will be hit directly.

9.  FAIL FAST ON ENV VARS. The API must crash on startup with a clear error message if any
    required env var (Section 9) is missing or malformed. Never silently default a secret.

10. NO MOCK DATA IN PRODUCTION ROUTES. Every API route reads/writes real MongoDB collections.
    Seed scripts for local dev are fine and live in /apps/api/src/scripts/seed.ts only.

11. CREDIT MOVEMENT MUST BE ATOMIC. Sending a proposal checks balance, LOCKS (reserves) one credit
    and creates the Proposal as a single MongoDB transaction (session). The credit is CHARGED
    (consumed) only when the proposal is accepted — by the creator, or by the brand accepting the
    creator's counteroffer — and RELEASED back to the brand on decline, withdrawal or expiry. Every
    one of those transitions is its own guarded transaction (Section 6.3, ADR-0002/0006). A brand
    must never be able to send two proposals off one credit via a race condition.

12. TIER IS DERIVED, NEVER SELF-REPORTED. followerCount and tier come from the OAuth-synced
    social account data, recalculated on a schedule. A creator cannot manually set their own tier.

13. RATE-LIMIT PROPOSAL SENDS. POST /api/proposals is rate-limited per brand (PRD 11.1). The
    credit cost is a spam deterrent, not a spam control — a funded brand can still flood inboxes.
    Enforce in middleware, before the credit transaction opens, so a rejected send never touches
    the wallet.
```

---

## 2. THE CONFIDENTIALITY RULE — IN DEPTH

This is the single most important piece of business logic in Creefi. Get it wrong once and the
entire product's trust model collapses — brands and creators both leave.

**The rule:** contact details (phone, email, exact @handle, payout/bank info) are a *gated field
set*, not a normal profile field. They live behind a `ContactReveal` lookup, not on the
`CreatorProfile` document's default serialization.

**Wrong — do not do this:**
```typescript
// WRONG: spreads the whole creator document, contact fields included
app.get('/api/creators/:id', async (req, res) => {
  const creator = await CreatorProfile.findById(req.params.id);
  res.json(creator); // leaks phone/email/handle to anyone who hits this route
});
```

**Right:**
```typescript
// RIGHT: explicit allowlist, contact fields never touch the response object
// unless a granted ContactReveal exists for THIS requester + THIS creator.
app.get('/api/creators/:id', requireAuth, async (req, res) => {
  const creator = await CreatorProfile.findById(req.params.id)
    .select('displayName tier categories bio barterOpen verifiedBadge portfolioUrls'); // no contact fields, ever, at query time

  let contact = null;
  if (req.user.role === 'brand') {
    const reveal = await ContactReveal.findOne({
      creatorId: creator._id,
      brandId: req.user.brandProfileId,
      status: 'granted',
    });
    if (reveal) {
      contact = await CreatorProfile.findById(creator._id).select(reveal.sharedFields.join(' '));
    }
  }
  res.json({ ...creator.toObject(), contact });
});
```

**Rules that follow from this:**
- Contact fields are excluded at the **query level** (`.select()`), not filtered out after the
  fact. Never fetch the full document and delete keys before sending — that pattern gets copy-
  pasted into a new route someday and the delete gets forgotten.
- `ContactReveal.sharedFields` is an explicit array (e.g. `['phone']` or `['phone', 'email']`) —
  a creator can share a phone number without sharing email. Never a boolean "shared: true" that
  implies everything.
- Auto-share is OFF at launch (`FEATURE_AUTO_SHARE=false`, founder Q4): contact moves only by an
  explicit creator share, on every tier. The rule below applies if it is ever switched back on.
- The auto-share toggle (`CreatorProfile.autoShareContact`) is only settable to `true` when
  `tier` is `nano` or `micro`. Reject the write with a 403 if a mid/macro/mega creator's profile
  update tries to set it — enforce this server-side, not just by hiding the toggle in the UI.
- Chat messages (`Message` collection) are only insertable into an **unlocked thread**. A thread
  unlocks two ways, and only these two (PRD 6.5):
  (a) `Proposal.status === 'accepted'` — brand asked first, creator accepted;
  (b) a `ContactRequest` with `status: 'open'` exists — creator reached outward to the brand first.
  A `sent` or `declined` proposal never unlocks chat. Check this in the route handler, not just by
  hiding the chat UI. Chat unlocking is NOT contact reveal — an unlocked thread still exposes zero
  contact fields until a `ContactReveal` exists.
- Write an integration test that asserts: a brand who has NOT been granted a ContactReveal gets
  `contact: null` from every creator-facing endpoint, no matter how the request is shaped. This
  test must exist before Sprint 3 is considered done.

---

## 3. DATA MODEL

```typescript
// apps/api/src/models/User.ts
interface User {
  _id: ObjectId;
  role: 'brand' | 'creator' | 'admin';
  email: string;
  phone?: string;
  passwordHash: string;
  createdAt: Date;
}

// apps/api/src/models/BrandProfile.ts
interface BrandProfile {
  _id: ObjectId;
  userId: ObjectId;
  companyName: string;
  city: string;
  industryCategory: string;
  gstNumber?: string;
  openToCreatorOutreach: boolean; // D03 mutual opt-in; default false
  deletedAt?: Date;               // set by account deletion (Section 11)
}

// apps/api/src/models/CreatorProfile.ts
interface CreatorProfile {
  _id: ObjectId;
  userId: ObjectId;
  displayName: string;
  bio: string;
  categories: string[];           // max 3, from fixed enum — see Section 6.2 of PRD
  tier: 'nano' | 'micro' | 'mid' | 'macro' | 'mega'; // DERIVED — never written by client
  followerCount: number;          // synced via OAuth, not user-editable
  engagementRate: number;
  socialAccounts: { platform: string; handle: string; connectedAt: Date }[];
  barterOpen: boolean;
  autoShareContact: boolean;      // only true-able when tier in [nano, micro] — enforced server-side
  verifiedBadge: boolean;
  portfolioUrls: string[];
  // GATED — never included in default .find()/.select() projections:
  phone?: string;
  email?: string;
  payoutDetails?: { bankAccount: string; ifsc: string };
  deletedAt?: Date;               // account deleted: gated fields $unset, socialAccounts emptied
}

// apps/api/src/models/Proposal.ts
interface Proposal {
  _id: ObjectId;
  brandId: ObjectId;
  creatorId: ObjectId;
  briefText: string;
  status: 'sent' | 'countered' | 'accepted' | 'declined' | 'withdrawn' | 'expired';
  chargePath: 'reserve' | 'free' | 'spend'; // 'spend' = legacy V1 charge-on-send rows
  expiresAt?: Date;              // DB-time deadline; a counter's validUntil while 'countered'
  creditSpent: number;           // always 1 at MVP, kept numeric for future variable pricing
  createdAt: Date;
  respondedAt?: Date;
}

// apps/api/src/models/ContactRequest.ts
// Creator reaching outward to a brand (PRD 6.5b / 7.3). Unlocks a chat thread on its own.
// It does NOT reveal contact — a separate ContactReveal is still required for that.
interface ContactRequest {
  _id: ObjectId;
  creatorId: ObjectId;           // always the initiator
  brandId: ObjectId;
  messageText: string;
  status: 'open' | 'withdrawn' | 'declined';
  createdAt: Date;
}

// apps/api/src/models/ContactReveal.ts
interface ContactReveal {
  _id: ObjectId;
  // Exactly ONE of proposalId / contactRequestId is set — the thread this reveal belongs to.
  proposalId?: ObjectId;
  contactRequestId?: ObjectId;
  creatorId: ObjectId;
  brandId: ObjectId;
  method: 'auto' | 'manual' | 'creator-initiated';
  sharedFields: string[];        // e.g. ['phone'] or ['phone','email']
  status: 'granted' | 'revoked';
  sharedAt: Date;
}

// apps/api/src/models/Message.ts
interface Message {
  _id: ObjectId;
  // Exactly ONE of these is set — enforce with a schema-level validator, not just convention.
  proposalId?: ObjectId;         // thread opened by an accepted proposal
  contactRequestId?: ObjectId;   // thread opened by a creator-initiated contact request
  senderId: ObjectId;
  text: string;
  createdAt: Date;
}

// apps/api/src/models/CreditWallet.ts
interface CreditWallet {
  _id: ObjectId;
  brandId: ObjectId;
  balance: number;
  transactions: { type: 'purchase' | 'spend' | 'refund'; amount: number; ref?: ObjectId; createdAt: Date }[];
}

// apps/api/src/models/Subscription.ts
interface Subscription {
  _id: ObjectId;
  brandId: ObjectId;
  plan: 'starter' | 'growth' | 'scale';
  monthlyCredits: number;
  renewsAt: Date;
  status: 'active' | 'canceled' | 'past_due';
}

// apps/api/src/models/PaymentOrder.ts
// A Razorpay order from creation to fulfilment. Exists so payment webhooks are
// idempotent: a gateway may deliver the same event more than once, and crediting
// a wallet twice for one payment is money invented from nothing.
interface PaymentOrder {
  _id: ObjectId;
  brandId: ObjectId;
  kind: 'credit-pack' | 'subscription' | 'escrow';
  razorpayOrderId: string;         // unique
  razorpayPaymentId?: string;
  amountPaise: number;             // stored in paise — never floating-point rupees
  currency: 'INR';
  creditsGranted?: number;         // credit-pack only
  plan?: 'starter' | 'growth' | 'scale';
  dealId?: ObjectId;               // escrow only
  status: 'created' | 'paid' | 'fulfilled' | 'failed';
  fulfilledAt?: Date;
  createdAt: Date;
}

// apps/api/src/models/Invoice.ts
// GST/TDS invoice for a fulfilled payment (PRD 7.2, Section 10 of the PRD).
interface Invoice {
  _id: ObjectId;
  brandId: ObjectId;
  paymentOrderId: ObjectId;
  invoiceNumber: string;           // unique, sequential per financial year
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  gstRate: number;                 // 18 at time of writing
  placeOfSupply: string;
  issuedAt: Date;
}

// apps/api/src/models/Deal.ts (optional escrow path only)
interface Deal {
  _id: ObjectId;
  proposalId: ObjectId;
  amount: number;
  escrowUsed: boolean;
  status: 'pending' | 'paid' | 'released' | 'disputed';
  razorpayOrderId?: string;
}

// apps/api/src/models/Review.ts (post-deal rating — PRD 9 & 7.2, P1, Sprint 6)
interface Review {
  _id: ObjectId;
  dealId: ObjectId;
  raterId: ObjectId;             // the User who wrote it
  rating: number;                // 1–5 integer
  text: string;
  createdAt: Date;
}

// apps/api/src/models/VerificationRequest.ts
interface VerificationRequest {
  _id: ObjectId;
  creatorId: ObjectId;
  status: 'pending' | 'approved' | 'rejected';
  kycDocs: string[];
  engagementAuditScore?: number;
  reviewedBy?: ObjectId;
}

// apps/api/src/models/BoostConfig.ts (singleton, admin-editable)
interface BoostConfig {
  tierWeights: { nano: number; micro: number; mid: number; macro: number; mega: number };
  engagementWeight: number;
  responseWeight: number;
  dealRateWeight: number;
}

// apps/api/src/models/PricingConfig.ts (singleton, admin-editable)
// Section 5 gives admins `PATCH /api/admin/pricing`, so prices cannot live in
// code. The constants in packages/shared-types are the seed values only; the
// payment path must read this document (Section 6.7 — amounts are authored
// server-side, and this is the server's copy).
interface PricingConfig {
  key: 'singleton';
  creditPacks: { id: string; name: string; credits: number; pricePaise: number }[];
  plans: { plan: 'starter' | 'growth' | 'scale'; monthlyCredits: number; monthlyPricePaise: number }[];
  escrowFeePaise: number;
  gstRatePercent: number;
  updatedAt: Date;
}

// apps/api/src/models/AuditLog.ts
interface AuditLog {
  _id: ObjectId;
  adminId: ObjectId;
  action: string;
  targetType: string;
  targetId: ObjectId;
  timestamp: Date;
}
```

Define every index explicitly, e.g.:
```typescript
CreatorProfileSchema.index({ tier: 1, categories: 1 });
CreatorProfileSchema.index({ userId: 1 }, { unique: true });
ProposalSchema.index({ brandId: 1, createdAt: -1 });
ProposalSchema.index({ creatorId: 1, status: 1 });
ContactRevealSchema.index({ proposalId: 1 }, { unique: true, sparse: true });        // sparse: proposalId is optional now
ContactRevealSchema.index({ contactRequestId: 1 }, { unique: true, sparse: true });
ContactRevealSchema.index({ creatorId: 1, brandId: 1, status: 1 });                  // the confidentiality lookup — Section 2
ContactRequestSchema.index({ creatorId: 1, brandId: 1 }, { unique: true });          // one open outward request per pair
ContactRequestSchema.index({ brandId: 1, status: 1 });
MessageSchema.index({ proposalId: 1, createdAt: 1 }, { sparse: true });
MessageSchema.index({ contactRequestId: 1, createdAt: 1 }, { sparse: true });
ReviewSchema.index({ dealId: 1, raterId: 1 }, { unique: true });                     // one review per rater per deal
PaymentOrderSchema.index({ razorpayOrderId: 1 }, { unique: true });                  // the idempotency key
PaymentOrderSchema.index({ brandId: 1, createdAt: -1 });
InvoiceSchema.index({ invoiceNumber: 1 }, { unique: true });
InvoiceSchema.index({ paymentOrderId: 1 }, { unique: true });                        // one invoice per payment
PricingConfigSchema.index({ key: 1 }, { unique: true });                             // singleton
```

---

## 4. FOLDER STRUCTURE

```
creefi/
├── CLAUDE.md                    # this file
├── creefi-prd.pdf                # product spec — read before Sprint 1
├── apps/
│   ├── web/                      # Next.js (latest stable), App Router
│   │   └── app/
│   │       ├── (public)/         # website: directory, sign-up, static pages
│   │       ├── client/           # brand portal — requires role=brand
│   │       ├── creator/          # creator dashboard — requires role=creator
│   │       └── admin/            # admin dashboard — requires role=admin
│   └── api/                      # Node.js + Express + TypeScript
│       └── src/
│           ├── models/           # Mongoose schemas (Section 3)
│           ├── routes/           # grouped by role — see Section 5
│           ├── middleware/       # auth.ts, rbac.ts, validate.ts (zod)
│           ├── services/         # tierCalculator.ts, boostRanker.ts, creditLedger.ts
│           ├── config/           # env.ts (fail-fast validation, Section 9)
│           └── scripts/
│               └── seed.ts       # local dev seed data only — never imported in prod code
└── packages/
    └── shared-types/             # zod schemas + inferred TS types, imported by both apps/web and apps/api
```

---

## 5. API ROUTES

**Public (no auth):**
- `GET /api/creators` — search/filter by tier, category, barterOpen. Returns allowlisted fields only (Section 2).
- `GET /api/creators/:id` — public masked profile. No contact fields ever, regardless of auth state here.

**Brand (requireAuth + requireRole('brand')):**
- `POST /api/proposals` — spends 1 credit (atomic transaction, Rule 11), creates Proposal.
- `GET /api/proposals` — brand's own proposals only (filter by `req.user.brandProfileId`).
- `GET /api/credits/balance`, `POST /api/credits/purchase`
- `POST /api/subscriptions/checkout`
- `POST /api/placements/feature` — paid featured placement purchase
- `GET /api/contact-requests` — inbound creator-initiated requests addressed to this brand.
- `POST /api/contact-requests/:id/decline` — brand closes a creator's outreach (re-locks the thread).
- `POST /api/proposals/:id/withdraw` — releases the locked credit of a pending request.
- `POST /api/proposals/:id/counter/accept|decline` — accept (consumes the credit, unlocks chat) or
  decline (releases it) a creator's counteroffer (ADR-0006).
- `GET/PATCH /api/brand/profile` — company details and `openToCreatorOutreach` (mutual opt-in, D03).
- `GET/POST /api/chat/:threadType/:threadId/messages` — `threadType` is `proposal` or `contact-request`. 403 unless the thread is unlocked (Section 2: accepted proposal, or open ContactRequest) AND the requester is the brand party on that thread.

**Creator (requireAuth + requireRole('creator')):**
- `PATCH /api/profile` — categories (max 3, reject 4th), barterOpen, autoShareContact (403 if tier not in [nano, micro]).
- `POST /api/social-accounts/connect` — OAuth flow, triggers tier recalculation (Section 6.1).
- `GET /api/proposals/inbox`
- `POST /api/proposals/:id/accept`, `POST /api/proposals/:id/decline`,
  `POST /api/proposals/:id/counteroffer` (keeps the credit locked — ADR-0006)
- `GET /api/brands` — brands that opted in to creator outreach (company, city, industry only).
- `POST /api/proposals/:id/share-contact` — creates the ContactReveal document (Section 2).
- `POST /api/contact-requests` — creator reaches outward to a brand (PRD 6.5b). Creates a `ContactRequest` with `status: 'open'`, which unlocks that thread's chat. Creates NO ContactReveal — reaching out is not revealing.
- `POST /api/contact-requests/:id/share-contact` — creates a ContactReveal with `method: 'creator-initiated'` for an outward thread.
- `DELETE /api/contact-requests/:id` — withdraw (`status: 'withdrawn'`); re-locks the thread.
- `GET/POST /api/chat/:threadType/:threadId/messages` — same gate as the brand-side route, creator party.

Only three paths may create a `granted` ContactReveal, and no others: `/proposals/:id/share-contact`, `/contact-requests/:id/share-contact`, and the auto-share branch inside `/proposals/:id/accept` when `autoShareContact === true`. Every one of them is creator-authenticated. No brand-role or admin-role route may ever create one.

**Any signed-in role (requireAuth):**
- `GET /api/threads` — the caller's unlocked threads (both thread types), last message only. No contact fields.
- `POST /api/account/password`, `GET /api/account/export` (own data only), `DELETE /api/account`
  (body `{ confirm: 'DELETE', password }`; admins get 403). Deletion returns locked credits, purges gated
  fields and KYC files, revokes reveals and closes open requests (Section 11).

**Creator — added 2026-12-11:**
- `GET /api/contact-requests/mine` — the creator's own outward requests.
- `GET /api/verification`, `POST /api/verification/documents` (raw body, PDF/JPEG/PNG by magic bytes,
  ≤5 MB, stored in GridFS bucket `kycDocs`), `DELETE /api/verification/documents/:key`.
- `GET /api/social-accounts/authorize-url` — provider URL + state; the redirect origin must be in CORS_ORIGINS.

**Added 2026-12-13 (portal completion):**
- Creator: `PATCH /api/profile/contact` — the creator's own phone/email (the values a ContactReveal releases);
  `null` clears one. Gated fields never travel on `PATCH /api/profile`.
- Chat `GET` returns `contactState`: creator side `{ share, onFile }` for this thread; brand side `{ contact }`
  resolved only through `resolveContactFor` (null without a granted reveal for the pair).
- Brand: `GET /api/subscriptions/current`. Plans are prepaid monthly orders; the expiry worker lapses a plan to
  `past_due` at `renewsAt`, and a lapsed plan can be bought again.
- Public: `POST /api/auth/reset-password` `{ token, password }` — redeems a support-issued, single-use,
  30-minute link; ends every earlier session (`User.passwordChangedAt`).
- Admin: `GET/PATCH /api/admin/rate-limits` (Section 6.6 config, `RateLimitConfig` singleton, seeded from env);
  `GET /api/admin/accounts`, `POST /api/admin/accounts/:id/reset-link`, `POST /api/admin/accounts/:id/suspend|reactivate`
  (reason required; admin targets refused). All audited.

**Admin (requireAuth + requireRole('admin')):**
- `GET /api/admin/verification-queue`, `POST /api/admin/verification/:id/approve|reject`
- `GET /api/admin/verification/:id/documents[/:key]` — KYC files; every view writes an AuditLog entry.
- `GET /api/admin/credit-ledger` — every transaction, traceable to a proposal
- `PATCH /api/admin/boost-config`
- `PATCH /api/admin/pricing` — credit price, subscription plan definitions
- `GET /api/admin/disputes`, `POST /api/admin/disputes/:id/resolve`
- All admin mutations write an `AuditLog` entry — no exceptions.

---

## 6. CORE BUSINESS LOGIC

**6.1 — Tier calculation** (`services/tierCalculator.ts`)
```typescript
function calculateTier(followerCount: number): Tier {
  if (followerCount < 10_000) return 'nano';
  if (followerCount < 100_000) return 'micro';
  if (followerCount < 500_000) return 'mid';
  if (followerCount < 1_000_000) return 'macro';
  return 'mega';
}
```
Runs on every OAuth follower-count sync (scheduled job, not on every profile read).

**6.2 — Boost ranking** (`services/boostRanker.ts`)
```
score = tierWeight[creator.tier]
      × (engagementWeight × creator.engagementRate
       + responseWeight × creator.responseScore
       + dealRateWeight × creator.dealCompletionRate)
```
Weights come from the singleton `BoostConfig` document, admin-editable — never hardcode weights
in the ranking query itself.

**6.3 — Protected credits** (`services/proposalLifecycle.ts`; ADR-0002, ADR-0006) — every step is
one MongoDB transaction guarded on the state it expects, so of two racing transitions exactly one wins:
```
send                 → wallet.balance −1, wallet.reserved +1, CreditReservation 'reserved', Proposal 'sent'
creator accepts      → reservation 'consumed' (reserved −1), Proposal 'accepted', chat unlocks
creator counters     → Proposal 'countered', reservation STAYS 'reserved', chat stays locked
brand accepts counter→ reservation 'consumed', Proposal 'accepted', chat unlocks
decline / withdraw / brand declines counter / deadline passes
                     → reservation 'released' (reserved −1, balance +1)
```
Deadlines compare against the database clock (`$$NOW`). A brand may hold only one open (`sent` or
`countered`) request per creator; a repeat request to a creator who already accepted one is free.
Reconciliation invariant: `reserved == Σreserve − Σconsume − Σrelease`.

**6.4 — Contact reveal on accept** — OFF at launch (founder Q4). When `FEATURE_AUTO_SHARE` is on:
inside the `/accept` handler, after setting
`proposal.status = 'accepted'`: if `creator.autoShareContact === true`, immediately create a
`ContactReveal` with `method: 'auto'`. Otherwise do nothing — the creator must call
`/proposals/:id/share-contact` separately.

Auto-share fires only on the proposal path. A creator-initiated `ContactRequest` never auto-shares,
whatever the tier or the toggle — the creator is starting a conversation, not handing over a phone
number.

**6.5 — Thread unlock** (`services/threadGate.ts`) — one function, used by every chat route on both
sides. Never re-implement this check inline in a handler.
```typescript
async function assertThreadUnlocked(threadType: 'proposal' | 'contact-request', threadId: ObjectId, userId: ObjectId) {
  if (threadType === 'proposal') {
    const p = await Proposal.findById(threadId).select('brandId creatorId status');
    if (!p || p.status !== 'accepted') throw new ThreadLockedError();
    return p;
  }
  const cr = await ContactRequest.findById(threadId).select('brandId creatorId status');
  if (!cr || cr.status !== 'open') throw new ThreadLockedError();
  return cr;
}
```
The caller then asserts `userId` is one of the two parties on the returned thread. Unlocked ≠
revealed: contact fields still require a granted `ContactReveal` (Section 2).

**6.6 — Proposal rate limiting** (Rule 13) — per-brand limit on `POST /api/proposals`, checked in
middleware before the credit transaction opens. A blocked send must not deduct a credit or create a
Proposal. Limit values live in admin-editable config, not hardcoded in the middleware.

**6.7 — Payment fulfilment** (`services/payments/`) — three rules, all non-negotiable:

1. **Verify before trusting.** Every webhook and every client-side confirmation is checked with an
   HMAC signature against `RAZORPAY_WEBHOOK_SECRET` / `RAZORPAY_KEY_SECRET`. An unverified payment
   callback is an open wallet: anyone who knows the endpoint could mint credits.
2. **Fulfil idempotently.** Gateways retry. Fulfilment flips `PaymentOrder.status` from `paid` to
   `fulfilled` inside the same transaction that credits the wallet, guarded on the current status,
   so a replayed webhook credits nothing the second time.
3. **Money is integer paise.** Never a floating-point rupee amount anywhere in the payment path.

Amounts are authored server-side from the pricing config. A client sends a pack or plan id, never a
price — a client-supplied amount is a client-chosen price.

---

## 7. DESIGN SYSTEM TOKENS

Pull these directly from `creefi-brand-guidelines.html` in this project — don't reinvent them.

```js
// tailwind.config.js — colors block
colors: {
  'creefi-deep':  '#012AA6',
  'creefi-blue':  '#005BD6',
  'creefi-cyan':  '#01CFF0',
  blue: { 50:'#EAF3FF',100:'#CCE1FE',200:'#99C4FF',300:'#5BA1FF',400:'#1E7EFF',
          500:'#0061E5',600:'#004EB7',700:'#003C8E',800:'#002B66',900:'#001C42' },
  cyan: { 50:'#EAFCFF',100:'#CCF7FE',200:'#99F0FF',300:'#5BE8FF',400:'#1EE0FF',
          500:'#00C5E5',600:'#009EB7',700:'#007B8E',800:'#005766',900:'#003942' },
}
```
Fonts (D19, founder-approved 2026-12-10): **Inter** for headings, body and UI; numbers (follower counts,
₹ amounts, credit balances) use Inter with tabular figures (`.font-number`). **Space Grotesk** is reserved for
the "Creefi" wordmark (`.font-wordmark`). IBM Plex Mono is retired from the UI. Tier badges use the ramp light→dark, nano→mega
(Section 6.4 of the PRD) — don't assign arbitrary colors to tiers.

---

## 8. SPRINT PLAN

Build in this order. Do not skip ahead.

1. **Sprint 1 — Foundations.** Repo scaffold (Section 4), Mongoose models (Section 3), auth +
   RBAC middleware, env validation (Section 9).
2. **Sprint 2 — Creator Dashboard core.** Profile CRUD, category selection (max 3), OAuth social
   connect + tier auto-calc, barter toggle. Public directory (read-only) on the website.
3. **Sprint 3 — Client Portal core.** Search/filter, masked profile view, credit wallet, proposal
   send (atomic deduction, Section 6.3). Manual admin matching acceptable here — no chat yet.
4. **Sprint 4 — The gate.** Proposal accept/decline, ContactRequest (creator outward), thread
   unlock (Section 6.5), chat on unlocked threads only, ContactReveal + auto-share logic
   (Section 2 & 6.4). Write the confidentiality integration test before closing this sprint.
5. **Sprint 5 — Payments.** Razorpay: credit pack purchase, subscription checkout, optional
   escrow (Deal model) + invoicing. Webhook fulfilment must be idempotent and signature-verified —
   see Section 6.7.
6. **Sprint 6 — Trust.** Verification queue (admin), Pro Creator badge, boost algorithm live
   (Section 6.2), post-deal Review, dispute workspace.
7. **Sprint 7 — Admin completeness.** Full audit log, pricing config, credit ledger view.
8. **Sprint 8 — Polish & DPDP.** Consent flows, data retention/erasure jobs, performance pass on
   search (target: <500ms at 10K creator profiles), mobile responsiveness across all three portals.

---

## 9. ENVIRONMENT VARIABLES

Fail fast on startup (Rule 9) if any of these are missing:

```
MONGODB_URI=
JWT_SECRET=
NODE_ENV=                      # development | staging | production
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=       # verifies webhook signatures — an unverified webhook is an open wallet
INSTAGRAM_CLIENT_ID=
INSTAGRAM_CLIENT_SECRET=
YOUTUBE_DATA_API_KEY=
NEXT_PUBLIC_API_URL=
ADMIN_SEED_EMAIL=              # for the first admin account, local/staging only
```

---

## 10. TESTING & QA EXPECTATIONS

- **Non-negotiable before merging any PR touching creator data:** the confidentiality integration
  test from Section 2 passes. It must cover BOTH thread types — a brand on an unlocked
  creator-initiated thread with no granted ContactReveal still gets `contact: null`.
- Thread-gate tests: posting a message to a `sent` proposal, a `declined` proposal, a `withdrawn`
  ContactRequest, and a thread the caller is not a party to must all 403.
- Rate-limit test: a brand blocked by the Rule 13 limiter loses no credit and creates no Proposal.
- Unit tests for `tierCalculator`, `boostRanker`, and the credit-deduction transaction
  (including the race-condition case — two simultaneous proposal sends against a 1-credit balance
  must result in exactly one success).
- RBAC test matrix: every route in Section 5 tested against all three roles, asserting 403 for
  the wrong role.
- No sprint in Section 8 is "done" without its own passing test suite, not just a manual click-through.

---

## 11. DPDP ACT 2023 — COMPLIANCE CHECKLIST

- Consent capture at signup (both brand and creator), purpose-limited to matchmaking — store the
  consent record, don't just show a checkbox and forget it.
- Data minimization: don't collect or store any field not used by tier calculation, matching, or
  payouts.
- Retention/erasure: a creator who deletes their account gets their gated fields (Section 2)
  purged, not just flagged inactive.
- Breach notification workflow stubbed out even before it's needed — better to have the hook
  and not need it than need it and not have it.

---

## 12. FOUNDER DECISIONS — 2026-12-11

Recorded in `docs/DECISIONS.md` and ADR-0001…0006. Where this list and older text above disagree,
this list wins.

- **Q1** — the V2 plan is the working spec, adopted rule by rule through ADRs.
- **Q2** — MongoDB stays (ADR-0001).
- **Q3** — credits are locked on send and charged only on acceptance (ADR-0002, ADR-0006).
- **Q4** — auto-share off, escrow off at launch (`FEATURE_AUTO_SHARE`, `FEATURE_ESCROW` default `false`).
- **Q5** — git at the monorepo root: `github.com/GrindX-Technologies/creefi` (private).
- **Q6** — prices are a live, admin-edited catalogue (`PricingConfig`, `PATCH /api/admin/pricing`,
  audited). Code constants are seed values only; no page may hardcode a price.
- **B10** — always the latest stable Next.js (ADR-0005).
- **C03** — contact grants are scoped to the brand–creator pair (ADR-0004).
- **Accounts (DPDP, Section 11)** — every role can export its data and delete its account;
  deletion purges a creator's gated fields and closes their open requests.

