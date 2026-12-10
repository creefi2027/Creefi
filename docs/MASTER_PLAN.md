# CREEFI | Product & Engineering Master Plan V2.0
**GrindX Labs — a product of GrindX Technologies Private Limited**  
**Proposed baseline · 10 December 2026 · Internal confidential**

## 0. Instructions to Claude Code
Act as a principal product architect, full-stack engineering lead, security engineer, QA lead and R&D coordinator. Build a maintainable, production-oriented Indian creator marketplace, not a static UI demo. Read this plan, CLAUDE.md, the original PRD and brand guidelines in `source/`, the decision register, backlog and relevant skills. The V1 documents are historical source material; this proposed V2 plan is the working specification once the founder adopts it. Do not silently alter pricing, credit triggers, privacy rules, provider choices or scope. Record conflicts and proposed changes as ADRs. If a repository exists, inspect it before scaffolding; preserve working features and data, do not overwrite. Never invent actual users, metrics, successful payments, API approvals or legal compliance. Demo records must be clearly marked and isolated. All examples in this plan are fictional.

Default assumptions: India-first; Kolkata pilot; INR; 18+ creators; responsive web/PWA; small GrindX engineering and operations team; initially no creator funds handled by Creefi. Implement incrementally, using fixtures and provider adapters until production credentials and approvals exist. A 16-week plan is indicative, dependent on team size and validation, not a promise. Build vertical slices, with actual persistence and tests, not all pages at once. Ask for founder approval at decisions with real expenditure, irreversible migration, public publication or live provider activation. Use local/staging by default.

## 1. Product thesis and strategic boundary
Creefi is a professional creator hub and self-service collaboration marketplace. Businesses can discover, compare, request, negotiate and manage work with creators directly. Creators get a shareable professional identity, free opportunities, rate cards, an inbox, portfolio, and project/business tools. Brands can hire for audience reach or content production; follower count is not a measure of creative skill. The north star is **monthly mutually confirmed collaborations**, not signups or gross follower count.

Brand promise: **Free to create. Pay to connect.** Creator retains negotiated compensation without mandatory Creefi commission; applicable taxes and optional third-party fees are distinct. Business pays for genuine accepted introductions, not rejections or silence. This combination is differentiation, not proof of exclusive invention; verify competitive positioning during R&D. Do not imply guaranteed sales, reach, engagement or completed deals.

Product surfaces: public discovery and creator pages; Creator Dashboard; Business Dashboard; Super Admin Dashboard. Submodules: Discover, Connect, Opportunities, Studio, Workspace, Network (later). Do not make separate apps or separate databases for every portal. Agencies are business organizations with team roles and multiple brand workspaces, not a fourth core portal. Talent managers are scoped delegates of creators, added after pilot.

### 1.1 V1 to V2 decision map
| V1 source decision | Proposed V2 decision | Reason |
|---|---|---|
| 1 credit deducted on send | Reserve on send; consume only on first qualified acceptance/counteroffer | Reduce wasted spend |
| Hidden creator identity/handle by default | Creator chooses public, protected or private visibility | Portfolio evaluation and inbound growth |
| Auto-share contact by tier | Explicit per-connection sharing for all tiers at launch; later opt-in per channel | Minimize unintended exposure |
| Creator outward request opens chat | Mutual opt-in before chat; paid discovery introductions follow normal credit rules | Prevent spam and accidental bypass |
| Nano/micro multiplier | Relevance score with neutral priors and modest small-creator exploration | Avoid zero-history lockout |
| Paid Pro verification | Free verification; separate paid tools | Trust not for sale |
| MongoDB only | PostgreSQL proposed for relational/ledger integrity; ADR before migrating any existing DB | Explicit change, not V1 fact |
| Next.js 14 | Supported stable LTS at implementation, lock patch | Maintainability |
| Optional escrow | Defer until provider, tax and legal review | Minimize liabilities |
| One app + 3 portals | Retain | Keep delivery lean |

### 1.2 Personas and initial market
Primary buyer: local SMB founder/marketer, D2C marketer, restaurant/salon/retail/entertainment business. Secondary: agencies and brand marketing teams. Creator: nano/micro regional influencer, UGC maker, professional content producer, larger creator/manager. Platform ops: support, trust, finance, growth and product managers. Start Kolkata/Bengali and English; add Hindi and additional cities after local liquidity. Use existing GrindX relationships and opt-in cross-promotion where appropriate, not automatic sharing of client or TablZ user data. Do not assume any existing client will participate.

### 1.3 Initial non-goals
No social-feed clone, mass automated outreach, scraping private or restricted social data, native mobile apps, AI-generated fake metrics, creator cash wallet, escrow, mandatory transaction commission, crypto, pay-to-verify, or microservices. No unapproved API spend. No mandatory creator premium subscription to access jobs. No guarantee of results. Start with manual verification and rule-based matching.

## 2. Revenue architecture and operating economics
### 2.1 Revenue streams, release order and pricing hypotheses
All prices in INR are suggested experiments, not confirmed tariffs. Display whether tax is included; finance/CA must approve invoicing and tax treatment. Credit purchases are cash billings, not automatically recognized revenue; unused paid credits can represent outstanding obligations. The checkout summary must show final payable amount, taxes, expiry/refund terms and service scope before payment.

| Stream | Offer | Proposed price | Release |
|---|---|---:|---|
| Connect packs | 5 / 20 / 50 / 100 credits | 299 / 799 / 1499 / 2499 | P0 |
| Intro | 3 credits once per verified eligible organization | 0 | P0 controlled pilot |
| Creefi Link | Creator-owned profile requests, unlimited basic inbound subject to abuse limits | 0 | P0 |
| Campaigns | Basic posting free; qualified shortlist connection uses 1 credit | 0 + credits | P1 |
| Business | Growth 30 credits / 3 active campaigns / 1 seat | 999/month | P1 |
| Business | Business 100 credits / 10 active campaigns / 5 seats | 2499/month | P1 |
| Business | Agency 300 credits / 30 active campaigns / 15 seats / multiple brands | 5999/month | P2 |
| Enterprise | Custom entitlements and SLA | 14999+/month | P3 |
| Creator Pro | Media kit themes, CRM, analytics, invoice tools | 199/month | P2 |
| Creator Pro Plus | Expanded storage, domain, advanced tools with quotas | 499/month | P2 |
| Boost | Creator profile 7 days; category slot 7 days; 30 days | 99 / 299 / 799 | P2 when traffic exists |
| Featured campaign | 7 / 30 days; targeted distribution | 499 / 1499 / 1999+ | P2 |
| Managed services | Local campaign / restaurant / UGC / D2C / multi-city | 9999 / 24999 / 29999 / 49999 / 99999+ | Manual P0 |
| Optional payment protection | provider-backed approved service fee | TBD | P3 gated |

Manage plan/catalog versions with effective dates, integer minor units, currency, entitlements, tax presentation, status and grandfathered terms. Never mutate historical order terms. Promotion pricing and ranking are separate. No hidden commissions or creator paywall for listing, receiving or applying. Use clearly sponsored slots only when impressions have meaningful value. For managed campaigns, quote management fees separately from creator pass-through costs; classify receipts with accountant, do not present total campaign budget as revenue.

### 2.2 Acquisition and free/paid boundary
- Marketplace discovery: an organization pays 1 credit for a new qualified introduction to a creator. Same organization + creator has at most one active introduction; existing active relationships may create repeat projects without a new credit (subject to blocking/revocation). This avoids charging for each negotiation or each project and creates an honest value proposition. Retain credit history when membership changes; other organizations are separate.
- Creator Link: explicit public `/<handle>` or `/c/<handle>/request` inbound flow is free to the visitor/brand, after login or verified email plus organization binding. Do not implement a fake client-supplied referral flag. A signed short-lived entry token records consented creator-owned entry; it does not reveal private contacts. Public profile visitors may legitimately bypass paid discovery by navigating to the creator's own link; accept this tradeoff, measure cannibalization, don't hide contact details to manufacture scarcity. If an active marketplace request exists, route to it; do not reclassify it to evade accounting. Free requests have separate quotas, blocking and anti-abuse rules. Creator can disable free inbound or require minimum budget. Repeat project free means no subscription required; sustained paid value is finding new creators and team tooling.
- Campaign application: creator applies free with a structured quote; brand can shortlist free. On invitation to connect with a shortlisted applicant, reserve one credit, notify creator, consume only when creator explicitly confirms availability/connection or submits a fresh qualified counteroffer. No charge for viewing applications or application alone. If prior active connection exists, reuse. Do not consume simply because the brand clicks shortlist.
- Creator-initiated outreach: launch only via eligible open campaigns or consented invitations; no unsolicited directory spam. An application is not an accepted connection. P2 creator-to-creator networking is separately opt-in and non-monetized initially.
- Sponsored placements: paid distribution is not guaranteed hires; label sponsored and report delivered impressions, not fabricated reach.

### 2.3 Protected credit state machine (authoritative rules)
| Trigger | Proposal action | Ledger action | Chat/access |
|---|---|---|---|
| Valid new paid request | PENDING, expires_at = DB now + 72h | Reserve 1 eligible credit | No chat, no private fields |
| Creator accepts before expiry | CONNECTED | Consume reservation once | Conversation created/unlocked |
| Valid structured counteroffer before expiry | CONNECTED + active counteroffer | Consume reservation once | Conversation created/unlocked |
| Declines before connection | DECLINED | Release reservation once | None |
| No response by expiry | EXPIRED | Release reservation once | None |
| Brand withdraws pending | WITHDRAWN | Release reservation once | None |
| Creator suspended before response | CANCELLED | Release reservation once | None |
| Creator declines after qualified connection / deal fails | CLOSED or agreement declined | No automatic return | Blocked/closed as applicable |
| Proven fraudulent/spam counteroffer or platform fault | Dispute and policy decision | Compensating adjustment; never edit history | Scoped review |
| Existing connection / eligible Link | PENDING | No credit reserve | Mutual acceptance still required |

A valid counteroffer is a specific revision of price/compensation, deliverables and timing, with expiry and an explicit intent to discuss. No placeholder responses or text-only spam; creator must be authorized and available. Counteroffer does not bind a contract. After acceptance a proposal is a connected thread, not necessarily a confirmed deal. Credit consumed once; subsequent quote revisions never charge again. The UI must explain this before sending. Decline/expire release service credits, not cash refund. Cash refunds follow separately published policy, consumer rights and provider review. Disputes around qualified responses need SLA and evidence; admin cannot silently reverse money.

### 2.4 Ledger implementation and invariants
Use non-transferable, non-withdrawable service credits for Creefi only. No peer transfers or creator cash balances. Define CreditAccount per organization; CreditLot (paid, promo, subscription, adjustment), CreditReservation, CreditEntry (append-only movement), PaymentOrder, PaymentEvent, Invoice, Refund, AdjustmentApproval, PriceVersion. Credit movements are integer units, not INR. Money fields use paise integers. No floating amounts. Separate service-unit ledger from financial reporting; link paid lots to order and allocated paid price. Purchase grant only after verified capture and currency/amount/order match; idempotency key unique per provider event and fulfillment. A single payment can create only one grant; multiple event IDs must not double grant. Store raw body securely only as needed, not sensitive card data.

Invariants: available >= 0, reserved >= 0; total granted + compensating additions = available + reserved + consumed + expired + revoked (net of adjustments with explicit direction); every reservation has exactly one terminal settlement; each paid proposal has one reservation; each active connection has a unique scoped relationship; old ledger rows never update/delete. Transaction locks account and reservation/connection in consistent order; enforce unique reference and use serializable retry or row locks as appropriate. All state transitions require current expected state and DB time. Reserve and proposal creation commit together, as do accept/counteroffer and consume + connection creation. Outbox event written same DB transaction; worker sends idempotent notifications after commit. Scheduler expires pending rows in batches; any accept after deadline fails even if worker late. If races occur, one transition wins. Replay requests with same idempotency key return same result; altered payload gets conflict. No client balance authority.

Recommended lot policy for pilot: paid pack no expiry initially (subject to legal/accounting review), introductory promo expires after 30 days with disclosure, monthly credits valid through cycle; consume eligible soonest-expiring lot first, then oldest. Reserve before expiry; honor existing pending 72h windows; if released after promotional/subscription lot expiry, apply transparent expiry immediately rather than silently extend; paid lot unaffected. Display credits expiring and current reservations separately. Renew only on verified subscription payment; cancel stops future renewals, not current entitlements until paid period ends. Payment failures/grace policies explicit. Cash refunds only eligible unused paid units per policy and provider reconciliation; freeze/refund matching lot first to avoid spend race. Chargeback: freeze affected credits/account if needed; support negative obligation outside spendable balance; investigate without erasing consumed entries. Dual approval for material manual adjustments; reason, ticket, actor, before/after and reversal reference. Finance exports reconcile captures, refunds, fees, credits and recognized revenue under approved accounting rules.

### 2.5 Unit economics and financial scenarios
Define billings as amount collected excluding GST and creator pass-through. Track recognized revenue separately (service fulfillment timing per CA). Example monthly billings assumptions, no overlapping subscription-included credit packs counted twice unless additional paid pack purchased:
| Scenario | One-time pack buyers | Business subscribers | Creator Pro | Boosts | Managed fee | Total monthly billings |
|---|---:|---:|---:|---:|---:|---:|
| Pilot | 25 × 799 | 0 | 0 | 0 | 2 × 9999 | 39,973 |
| Traction | 150 × 799 | 30 × 999 | 100 × 199 | 20 × 499 | 4 × 15000 | 239,700 |
| Scale illustration | 500 × 799 | 50 × 2499 | 1000 × 199 | 200 × 499 | 10 × 25000 | 1,073,250 |
These are mathematical scenarios, not forecasts or profit. Contribution = recognized revenue – payment fees – refunds/chargebacks not already netted – variable support/verification/media costs – direct delivery cost. Operating surplus = contribution – fixed salaries, infrastructure, sales, admin. Track CAC by cohort, repeat brand spend, gross margin per stream, paid conversion, accepted-credit cost, liability of unused units and runway. Managed fees have delivery labor costs. Test price points with actual willingness to pay; avoid subsidizing free campaigns with expensive verification. Founder sets CAC ceiling from contribution/LTV evidence rather than arbitrary ad spend. A 20-credit pack at ₹799 yields ₹39.95 per consumed unit before taxes/fees, a critical unit metric. If 40% of attempts connect, a brand can make ~50 attempts to consume 20 credits; cap outstanding requests to prevent spam, not to sell wasted credits.

## 3. Roles, permissions and tenancy
Single user identity may have creator and business memberships; explicit active role/organization switch, no duplicate signups required. Creator resource owner is creator profile, business resource owner is organization + brand workspace. Super Admin is platform-only, MFA required, no signup path or client-granted role. No trusting request body organizationId; derive from authorized session/membership and check resource scope. Admin roles are permissions, not blanket access.

| Permission | Creator owner | Business owner | Business manager | Recruiter | Finance | Analyst | Super Admin / scoped ops |
|---|---|---|---|---|---|---|---|
| Edit creator profile/visibility | own | no | no | no | no | no | moderation only |
| Browse permitted creators | yes limited | yes | yes | yes | optional read | read | ops read |
| Buy credits | no | yes | by grant | no | yes | no | view/reconcile |
| Send requests / spend credits | no | yes | yes | delegated cap | no | no | no impersonation |
| Accept/decline/counter | own | no | no | no | no | no | dispute only |
| Manage campaigns | apply | yes | yes | scoped | no | read | moderate |
| Chat & contact reveal | participant; grant own | participant | scoped | scoped | no | no | ticket-scoped break-glass |
| Confirm agreement / revisions | own | yes | authorized | by grant | read if permitted | no | no fake confirmation |
| Manage project deliverables | own | yes | yes | scoped | read status | read aggregates | dispute scope |
| Invite/remove team | no | yes | delegated | no | no | no | platform policy |
| View invoices | own platform fees | yes | by grant | no | yes | no | finance scope |
| Edit pricing/catalog | no | no | no | no | no | no | product/finance approval |
| Approve manual credit adjustments | no | no | no | no | no | no | separate finance approver |
| Export or delete personal data | own via workflow | own/org authorized | no by default | no | no | no | privacy operator |

Admin roles: ROOT_ADMIN (emergency, not daily), OPS_ADMIN, TRUST_REVIEWER, FINANCE_OPERATOR, FINANCE_APPROVER, SUPPORT_AGENT, CONTENT_MANAGER, GROWTH_ANALYST, READONLY_AUDITOR. Root accounts provisioned through audited bootstrap; no shared passwords. Support view redacted and case-bound. Every privileged action records actor, scope, reason and correlation ID. Creator manager delegation P2: invite/accept/revoke; scopes profile editing, negotiations and project access; explicit creator permission for contact reveal or signing. No manager access to unrelated PII. Apply permissions in API, workers, WebSockets, search serialization, file downloads and exports.

## 4. Public website and entry flows
Routes: `/`, `/discover`, `/discover/[city]/[category]`, `/c/[slug]`, `/c/[slug]/request`, `/opportunities`, `/pricing`, `/how-it-works`, `/for-creators`, `/for-business`, `/trust`, `/help`, `/legal/*`, `/auth/*`. Public profile route must not collide with reserved slugs. Public users see consented fields only; protected/private profiles use safe projections; no search index leakage. SEO canonical, sitemap for eligible pages, noindex for private/empty pages; privacy change removes public visibility promptly, CDN invalidation and deindex workflow. No scraping third-party content; creator-uploaded/licensed portfolio. Report profile and accessibility.

Signup: select intended role → verify email → creator age declaration or business organization → accept versioned terms and privacy notice → complete onboarding → verification optional for creator publishing as policy, mandatory business identity check before paid/outbound actions → active dashboard. Google OAuth optional after research; no unnecessary phone OTP spend. Use short-lived secure sessions and verification links. Creator signup offers manual account proof fallback; no automatic trust badge. Business organization creation records legal/trading name, city, website (optional), industry, contact, GSTIN only when needed for invoices, membership owner. Business admin reviews risk and verification; no public sensitive docs.

Public discover card: display name/alias, category, location coarse, languages, platform-specific metrics and freshness, verified labels, rate range, collaboration type, availability, portfolio preview, request CTA. Creator can hide handle but should allow meaningful preview. Public rate card is indicative unless accepted agreement; show usage rights extras. Search filters by deliverable, platform, city, remote, niche, language, price, availability, barter, audience region if allowed, verification and tier. No exact home address. Contact numbers/email/payout data never appear in public JSON, metadata, client hydration, image EXIF, or logs. Warn that creators' own public links can expose identity and that once shared, contact cannot be unshared from recipient memory.

## 5. Creator Dashboard — full information architecture
Base `/creator`; shell sidebar + mobile nav, profile switcher, global notifications, quick actions, help. Onboarding checklist and actionable empty states. All APIs derive owner context. P0 = pilot, P1 = post-pilot collaboration depth, P2 = paid/scale.

| Screen / route | Purpose and key behavior | Phase |
|---|---|---|
| `/creator` | Overview: views, unread requests, response SLA, active projects, pending actions; computed from authorized data | P0 |
| `/creator/onboarding` | Stepper: identity, city, categories, languages, channels, portfolio, rates, visibility, preview/publish | P0 |
| `/creator/profile` | Edit public bio, alias, content niche, service regions, availability, link settings, preview | P0 |
| `/creator/social` | Connect/disconnect authorized accounts; manual proof, metric source and freshness, per-platform tier | P0 |
| `/creator/portfolio` | Upload media, captions, categories, proof and rights; ordering, delete | P0 |
| `/creator/services` | Service packages, starting/fixed/custom prices, delivery days, revisions, rights extras | P0 |
| `/creator/inbox` | Filter new/pending/connected/declined/expired, deadlines and brand verification | P0 |
| `/creator/inbox/[id]` | Structured brief, buyer reputation, budget, compensation, terms; accept, decline, counteroffer; block/report | P0 |
| `/creator/messages/[id]` | Authorized conversation, quote cards, attachments, contact grant, report | P0 |
| `/creator/agreements/[id]` | Review version, offer/accept/reject; both agree exact version; amendments | P0 minimal |
| `/creator/projects/[id]` | Scope, due dates, files, delivery evidence, revisions, approval, completion | P1 (minimal status in P0) |
| `/creator/opportunities` | Filter published campaigns; submit quote, track, withdraw application | P1 |
| `/creator/calendar` | Availability, due dates, shooting slots; timezone handling | P1 |
| `/creator/media-kit` | Shareable page, QR/link, export PDF; metric labels; design templates | P1 |
| `/creator/earnings` | Self-reported external compensation, due/paid/disputed tracking; never label as Creefi payout | P1 |
| `/creator/contacts` | Authorized connections, repeat project, notes and CRM | P1 |
| `/creator/analytics` | Profile views, qualified requests, acceptance, channel attribution, metric snapshots | P1 |
| `/creator/reviews` | Reviews after eligible completion, reply/report | P1 |
| `/creator/pro` | Plan comparison, checkout, renewal, usage; no pay-to-verify | P2 |
| `/creator/network` | Opt-in networking/collaboration, no feed at MVP | P2 |
| `/creator/settings/*` | Security, preferences, visibility, blocked users, consent, export/delete, notification opt-in | P0 |

### 5.1 Onboarding and verification
Draft profile → optional manual review/account ownership → approved publication (admin policy may require review) → discoverable if active/consented → pause/resume/archived. Profile completeness is not verification. For manual ownership ask for proof of control using minimally invasive challenge; private evidence access limited and retained per policy. Distinguish identity verified, social ownership verified, API metrics, self-reported data, recently active, reliable collaborator and Pro membership. Do not imply authenticity of all followers from OAuth alone. Handle rejected verification with reasons and appeal. Reverification on ownership or material changes; stale badge removed or labeled. Creator can set work categories independently of tiers and language. Niche list admin-moderated; allow request new category.

### 5.2 Creator request actions
Creator receives in-app and email; no private contact sent in notification. Request view contains client company, verification, previous rating if eligible, brief, dates, budget/range, deliverables, compensation type, usage rights, exclusivity, revision limit, deadlines and expiry. On decline choose optional reason; never pressure to reveal contacts. On counter specify deliverables, price, currency, barter fair-value if relevant, dates, revisions, rights and quote expiry. On acceptance or valid counter, unlock conversation; explicit separate contact share dialog selects fields and organization recipients. Never reveal payout/bank data. Recipient sees only granted fields within proposal/relationship scope and active access; revocation prevents future fetch, does not retract copies. Creator may revoke or block; audit and notify as appropriate. Brand cannot force disclosure.

### 5.3 Creator service catalog
Service types: Reel, Story, post, carousel, YouTube integration, dedicated video, UGC, photography, event appearance, podcast, LinkedIn, ambassador, custom. Price types fixed/from/quote-only. Deliverable specification, channel, duration, number, turnaround, revisions, content production, usage term, ad rights, exclusivity, travel and add-ons. Store offers versioned; changing rate does not mutate historical quotes. Support paid, barter, hybrid, affiliate, gifted/no-post-required (explicitly not forced deliverable), long-term. Affiliate terms must define measurement and payout externally; do not build affiliate tracking/settlement until P2/P3 research. Disallow prohibited/illegal campaign categories and age-restricted policy breaches.

## 6. Business Dashboard — full information architecture
Base `/business` (redirect legacy `/client` only if safe). Organization switcher, brand workspace selector, credit balance, team roles, quick request, campaign creation and alerts. Agency owns multiple workspaces; each request/project has workspace attribution and organization-scoped shared balance. Team permissions and per-seat spend limits. No cross-workspace export unless permitted.

| Screen / route | Purpose and key behavior | Phase |
|---|---|---|
| `/business` | Dashboard: accepted connections, pending, campaign/project statuses, credit availability/reserved | P0 |
| `/business/onboarding` | Org details, verification, billing identity, goal, invite optional | P0 |
| `/business/discover` | Filters, results, sorting, verified/fresh data, saved search | P0 |
| `/business/creators/[id]` | Authorized creator profile, packages, audience data if available, request CTA | P0 |
| `/business/shortlists` | Save lists and compare creators; no arbitrary private exports | P0 |
| `/business/requests/new` | Structured brief, preview exact charge/free reason, idempotent send | P0 |
| `/business/requests` | Pending/accepted/declined/expired, status and credit movement | P0 |
| `/business/requests/[id]` | Status, details, counteroffers, withdraw pending, agreement link, report | P0 |
| `/business/messages/[id]` | Authorized chat; approved contact access; negotiation timeline | P0 |
| `/business/agreements/[id]` | Accept exact quote version; revision; cancellation terms | P0 |
| `/business/campaigns` | Draft/published/paused/closed campaigns, applications | P1 |
| `/business/campaigns/new` | Wizard for objective, audience, budget, deliverables, dates, language, eligibility | P1 |
| `/business/campaigns/[id]/applications` | Review, shortlist, invite/connect, reject; creator free to apply | P1 |
| `/business/projects` | All confirmed collaborations, filters, due dates and status | P1 |
| `/business/projects/[id]` | Deliverable checklist, approval/revision, external payment tracking, completion | P1 |
| `/business/credits` | Available/reserved/expiry breakdown, packs, ledger, receipts, refunds | P0 |
| `/business/checkout/[id]` | Server-created order, provider checkout, pending/reconcile/error states | P0 |
| `/business/billing` | Tax invoice/download, transaction status, billing settings | P0 |
| `/business/reports` | Conversion funnel, cost per connection, campaign performance and provenance | P1 |
| `/business/team` | Invite, suspend, permissions, spend cap, audit | P1 (owner-only P0 if feature disabled) |
| `/business/workspaces` | Multi-brand management for eligible agency | P2 |
| `/business/subscription` | Plan, entitlements, upgrades/downgrades, cancel | P1 |
| `/business/settings/*` | Org profile, security, notifications, blocks, export and deletion | P0 |

### 6.1 Direct hiring wizard
Step 1 choose creator/service or custom brief. Step 2 objective, campaign title, audience, platforms, format and deliverable quantities. Step 3 location/remote, shoot/publish dates, approval and turnaround. Step 4 budget range, compensation type, cash and barter separately, usage rights, paid ads/whitelisting, exclusivity and revisions. Step 5 brand details and attachments (scanned). Step 6 eligibility check (verified business, available creator, accepted terms, no block, no duplicate, rate limits, permission, balance or valid free pathway) and cost preview. Step 7 submit with idempotency key, reserve atomically, show deadline and status. Insufficient credits → offer pack → verified checkout → return to draft; never auto-send after payment without explicit action. Creator response updates status and notifications. Bulk invites later require per-recipient review, per-request outcome, idempotency and aggregate quote; no spam blasting or automatic credit consumption.

### 6.2 Campaign marketplace
Draft → moderation (risk-based) → published → paused or closed → archived. Creator application states submitted, shortlisted, invitation sent, connected, rejected, withdrawn, expired. Campaign budget is not a platform escrow balance; count proposed/committed amounts from agreements, warn over budget, do not claim funds held. Brand cannot access private contact through application or shortlist. Creator applies with rate, package, availability and brief response; can withdraw before connection. Brand invites with paid protected credit if no existing connection. Request flow handles expiry/refund. Apply eligibility filter but avoid unjust discrimination. Only authorized organization can see unpublished drafts/applicant details. Public campaign page reveals intended summary and no sensitive data. Close campaign stops new applications and invitations; existing agreements remain. Creator can report unsafe briefs.

### 6.3 Reporting
Show search → profile view → send → valid connect → mutually confirmed collaboration → completed funnel; distinguish event counts vs unique users. Source-tag social performance (API/manual/self-reported), no guaranteed ROI. Cost per connection = consumed attributable paid credit allocation / qualified paid connections; zero denominator = N/A. Campaign metrics use consistent date ranges/time zones; protect small audience demographic groups and don't expose personal follower data. Export only authorized scoped rows; signed links, expiry and audit. Revenue on Super Admin only, not client-wide global numbers.

## 7. Super Admin Dashboard — platform control plane
Base `/admin`; use distinct protected layout and admin session/MFA step-up. No public admin registration. Global search returns redacted results with role permissions. All sensitive actions require reason and, where defined, approval. Every grid has server pagination, filters, empty/error states, data freshness and authorized CSV export. Dashboard aggregates do not reveal raw private records. Do not expose secrets through settings screens.

| Screen / route | Data & functionality | Phase |
|---|---|---|
| `/admin` | CEO dashboard: activated supply/demand, response funnel, qualified connections, deals, platform billings, recognized revenue (if reconciled), outstanding credit units, disputes, integrations, alerts | P0 |
| `/admin/creators` | Search profiles, draft/live/suspended, categories, tiers, metric source, verification, abuse; inspect scoped record | P0 |
| `/admin/creators/[id]` | Profile, social account metadata (no token), publishing decisions, verification, status and activity; suspend with reason, restore/appeal | P0 |
| `/admin/businesses` | Organizations, owner, verification, risk, workspaces, credit account status | P0 |
| `/admin/businesses/[id]` | Memberships, requests, plan, flags, billing references and scoped actions | P0 |
| `/admin/verification` | Queue by identity/social/business, assignment, review evidence in protected viewer, request correction, reject/approve, audit | P0 |
| `/admin/requests` | Status, SLA, reserve/consume/release links, fraud flags; no accept on behalf | P0 |
| `/admin/connections` | Active/closed relationships, grants metadata, duplicate risk; no blanket contact access | P0 |
| `/admin/campaigns` | Draft moderation, publish/hold/reject/appeal, applications counts, sponsored inventory | P1 |
| `/admin/projects` | Authorized project status, overdue flags, escalations, case-specific inspection | P1 |
| `/admin/disputes` | Tickets, evidence, assignments, SLA, responses, resolution and appeal; restricted message access | P0 |
| `/admin/moderation` | Reports, impersonation, harassment, suspicious metrics, media review, blocks | P0 |
| `/admin/finance` | Captured/failed/refunded orders, chargebacks, provider fees, settlement reconciliation | P0 |
| `/admin/finance/credits` | Lots, reservations, entries, expiry, anomalies, orphan detector and reconciliation | P0 |
| `/admin/finance/adjustments` | Maker/checker requests, reason, ticket, approve/reject, append compensation | P0 |
| `/admin/finance/invoices` | Invoice status, immutable numbering, credit notes, exports approved by finance | P0 |
| `/admin/monetization/packs` | Draft/active/retired price versions, unit cost, tax display, expiry policy, publish with authorization | P0 |
| `/admin/monetization/plans` | Entitlement matrix, seats, quotas, versions, subscriptions, grandfathering | P1 |
| `/admin/monetization/promotions` | Inventory, labels, pricing, placement dates, impression reporting and refunds policy | P2 |
| `/admin/managed` | GrindX lead, scope, quote, separately accounted management fee, campaign staff | P1 (manual P0) |
| `/admin/taxonomy` | Categories, services, cities, languages, synonyms, merge/redirect impact, moderation | P0 |
| `/admin/matching` | Versioned weights, exploration budget, experiments, backtest, rollback; no paid trust influence | P1 |
| `/admin/content` | Public FAQs, pricing copy, announcements, policy versions, CMS drafts and publish | P1 |
| `/admin/notifications` | Versioned transactional templates, opt-in campaign templates, delivery log and failed jobs | P1 |
| `/admin/analytics` | Activation, retention cohorts, conversion, attribution, unit economics, city/niche liquidity, CSV | P1 |
| `/admin/privacy` | Consent versions, export/delete tickets, retention schedule, incident and grievance tracking | P0 |
| `/admin/team` | Staff roles, invitations, MFA, access review, disable, emergency account policy | P0 |
| `/admin/audit` | Immutable action metadata, filter actor/target/reason/correlation, export to restricted auditor | P0 |
| `/admin/system` | Feature flags, provider health, queues, retries, storage, DB health, backups, release version | P0 |

### 7.1 Admin operational workflows
**Verification:** submitted → assigned → in_review → needs_info / approved / rejected → appeal → re-review. Reviewer sees minimized evidence via expiring signed URL; cannot download unless role permits. Approval changes badge state only after transaction and audit. Expiry/revocation and creator notices. KYC is not a paid product. Use risk-proportionate proofs and do not collect government IDs unless necessary and legally approved. Retain only evidence required for documented purposes.

**Refund/adjustment:** finance operator opens case → system computes eligible lot and affected orders → place temporary hold if necessary → independent approver confirms → service sends idempotent provider refund request if cash refund → provider reconciliation → append financial and unit entries → issue credit note when applicable → notify business. Provider failure leaves pending/retry state; do not mark paid/refunded prematurely. Differentiate returned reservation from refund of money. Restrict support to requesting adjustments, not executing them.

**Moderation:** intake → triage severity → preserve necessary evidence → temporary safety action if policy allows → investigator review → resolution with reason and user notice → appeal route → final decision. Creator/business suspension invalidates ability to submit/accept; release unconnected reservations by a controlled worker. Existing contracts stay visible to authorized parties as appropriate; do not delete financial history. No automatic irreversible bans solely from anomaly score.

**Pricing:** draft catalog version → validate price, entitlement, tax and customer-facing copy → approved publish effective date → orders reference immutable version → analytics cohort comparison → retire or roll back future offers. Existing paid terms honored. Do not expose an arbitrary “change balance” input or direct database editor in admin.

**Support:** verified ticket requester → redacted overview → explicit case-bound access request to messages/contact if necessary → limited time access with reason → resolution → access expires → audit. Users can report issue from proposal/project/chat. No silent admin impersonation. If later support impersonation is approved, read-only and conspicuously logged, never allow payment/consent/acceptance actions.

## 8. Cross-portal workflows and domain state
```mermaid
flowchart TD
  A[Business verified and onboarded] --> B[Discover creator or open campaign]
  B --> C[Structured request and price preview]
  C --> D{Existing connection or eligible Link?}
  D -->|Yes| E[Free request pending]
  D -->|No| F[Reserve credit and create pending request atomically]
  E --> G[Creator inbox]
  F --> G
  G --> H{Creator response before expiry}
  H -->|Decline, expire, withdraw| I[Close request and release reserve if any]
  H -->|Accept or valid counteroffer| J[Consume reserve if any and unlock chat]
  J --> K[Optional explicit contact reveal]
  J --> L[Versioned offer and mutual acceptance]
  K --> L
  L --> M[Confirmed collaboration]
  M --> N[Deliverables, approvals, external payment status]
  N --> O[Mutual completion and eligible reviews]
  I --> P[Audit and notify]
  O --> P
```

### 8.1 State machines
- Proposal: DRAFT (no reservation) → PENDING → CONNECTED / DECLINED / EXPIRED / WITHDRAWN / CANCELLED. CONNECTED → CLOSED (connection may separately persist); no terminal-to-pending transition; create new request if eligible. Separate connection state ACTIVE / CLOSED / BLOCKED with unique active org-creator scope. Existing connection can be closed for future requests; privacy access removed as appropriate. New paid connection after voluntary closure requires explicit fee preview; prevent repeated closures used to manufacture fees.
- Quote: DRAFT → OFFERED → ACCEPTED / REJECTED / SUPERSEDED / EXPIRED. Version immutable after offer; counter revision produces next version. Agreement requires independent actor consents on identical snapshot; no auto-sign from opening chat. Consent timestamp, version and relevant audit metadata. Any change after confirmation is amendment requiring both; previous version retained.
- Project: CONFIRMED → IN_PROGRESS → DELIVERED → REVISION_REQUESTED → DELIVERED → APPROVED → COMPLETED; branch CANCEL_REQUESTED / CANCELLED / DISPUTED with authorized policy. Multiple deliverables independently pending/submitted/revision/approved; project derived from states. Completion require mutual confirmation or a documented dispute resolution path; no fake completion after deadline. MVP minimal project status; full delivery system P1. External payment status separate UNREPORTED / DUE / REPORTED_PAID_BY_BRAND / ACKNOWLEDGED_BY_CREATOR / DISPUTED. Never represent as provider-verified transfer. Creator can submit invoice externally; platform's own invoices cover its fees.
- Review: eligible participant after mutual completion; one review per party per project; pending moderation, published, removed/appealed. Blind bilateral publication when both submit or window closes (proposed 14 days); no extortion, no purchasing reviews. Deal confirmations from both sides only; external completion can be self-reported but distinguish mutually attested vs provider verified.
- Payment order: CREATED → CHECKOUT_PENDING → CAPTURED / FAILED / EXPIRED; CAPTURED may later be PARTIALLY_REFUNDED / REFUNDED / DISPUTED. Provider events may arrive out of order; canonical provider status plus internal reconciliation; no trusting browser redirect or amount supplied by client.
- Contact grant: GRANTED → REVOKED / EXPIRED; fields, recipient organization and authorized participant membership, proposal/connection, creator actor and timestamp. User consent not bundled with acceptance. Revoke future retrieval and invalidate cache, warn previously copied data cannot be recalled.

### 8.2 Brief and agreement content
Campaign title, parties and workspace, objective, target audience, channel, language, location, formats and quantity, filming/delivery/publish schedule, compensation split (cash/product/affiliate), taxes, invoicing party, usage rights (duration, territory, media, paid ads, whitelisting), exclusivity window/category, revisions, cancellation/no-show terms, product delivery and return, content approval, disclosures, payment deadline, metrics/reporting, confidentiality, dispute mechanism. Save immutable agreement JSON snapshot and hash/version. Terms must be reviewed by lawyer; no claim that a generated document alone satisfies contract law. Support explicit acceptance, version change and audit. Include ASCI material-connection disclosure reminder for paid/barter/gifted cases and category-specific restrictions. No automatic publishing to social accounts.

### 8.3 Notifications and real-time events
Event keys: `request.created`, `request.accepted`, `request.countered`, `request.declined`, `request.expiring`, `request.expired`, `credit.reserved`, `credit.consumed`, `credit.released`, `payment.captured`, `payment.refunded`, `contact.granted`, `contact.revoked`, `quote.offered`, `agreement.confirmed`, `deliverable.submitted`, `deliverable.revision_requested`, `project.completed`, `verification.updated`, `support.updated`. Outbox event + dedupe per recipient/channel. In-app inbox + email default with preferences; marketing opt-in separate; WhatsApp later after provider consent/cost review. Never send contacts, tokens or full confidential messages in notification payload. WebSocket validates session at connect and on room join, checks membership on each message and revokes on block/session logout. Durable DB message history, ordered by server cursor, optimistic UI reconciles. Attachment upload private by default with scan/quarantine, signed URLs and authorization. Users can block/report; no claim chat is end-to-end encrypted if server moderation is possible.

## 9. Creator discovery, ranking and R&D
Tier boundaries per platform: Emerging <1K, Nano 1K–<10K, Micro 10K–<100K, Mid 100K–<500K, Macro 500K–<1M, Mega >=1M. Unknown data = unclassified, not Emerging. Never sum cross-platform follower counts as unique reach. Separate professional service type, niche, language, platform, content category (up to three primary categories plus approved tags), audience region and creator location. UGC-only creators can rank without follower metrics. Use coarse geo (city/region), not private address.

Algorithm V1: hard eligibility (active, visibility, consent, not blocked, applicable platform/service, capacity, explicit constraints). Soft relevance = 0.25 category/service match + 0.20 audience/engagement quality + 0.15 location/language + 0.15 budget fit + 0.10 response + 0.10 reliability + 0.05 verification/freshness. Each normalized 0..1, documented calculation and data source. Unknown features get neutral prior and missing-data signal; prior smoothing for new creators; use platform- and format-specific metric windows and medians; no universal engagement comparison. UGC searches reweight audience component to portfolio fit with versioned separate configuration. Small creator exploration modest and opt-out via explicit tier filters; diversify across new/established creators. Exact filters respected. Add explainable reasons e.g. city and available budget. No paid boosts in organic relevance; sponsored placements separated and labeled. Track ranking version, filter set, exposure, qualified response, confirmed collaboration; minimize identifiers. Do offline evaluation and A/B only after sufficient sample size, evaluate bias/new creator visibility, spam and success; fallback to deterministic relevance if stale provider metrics. No AI dependency for MVP.

Social data: provider adapters with `connect`, `refresh`, `disconnect`, `fetchMetrics`, `capabilities`, `health`; per-account ownership status, encrypted token reference, granted scopes, token expiry, sync status, last success, platform external ID unique. Manual evidence alternative for personal/unavailable accounts with source labels and review date. OAuth state/PKCE where supported, redirect allowlist, minimum scopes, revocation/deletion and provider terms. Never scrape restricted/private data or bypass quotas. Refresh schedules adapt to quota and active creators; retry jitter, circuit breaker, stale state UI. Separate public metric snapshots and private analytics; explicit consent to share demographics. Fraud risk signals (unusual jumps, repetitive engagement, evidence inconsistencies) trigger human review, not automatic accusation.

## 10. Technology and repository architecture
Recommended: pnpm workspace/monorepo; supported stable Next.js LTS (verify support policy at bootstrap; Next.js 16 was proposed, not immutable), React, TypeScript strict, Tailwind CSS and shadcn/ui primitives, motion sparingly, Node.js supported LTS + Express TypeScript API, PostgreSQL supported major, Prisma with SQL migrations where needed, Zod, Redis + BullMQ, Socket.IO, S3-compatible storage, Razorpay for platform fee checkout, transactional email provider, Docker Compose locally and VPS pilot with TLS/Cloudflare, monitoring and backups. Original V1 explicitly selected MongoDB; this plan intentionally recommends Postgres for ledger and relations. If code already uses Mongo, document tradeoffs and migration plan; don't destroy data. Keep one source of business logic in API/domain services, not duplicate between Next handlers and Express. Use reverse proxy same origin `/api/v1`, avoid unnecessary cross-origin cookies. No microservices initially. Separate worker process shares domain packages. For lean pilot, single server may be acceptable with offsite backup and external object storage; no high-availability claim. AWS later if reliability/usage justifies.

```
creefi/
  CLAUDE.md
  .claude/skills/<skill>/SKILL.md
  .claude/agents/<agent>.md
  source/                     # V1 immutable historical reference
  docs/                       # V2 plan, decisions, backlog, runbooks, ADRs
  apps/web/                   # Next: public /creator /business /admin
  apps/api/src/modules/       # auth, org, creator, discovery, request, campaign,
                              # chat, agreement, project, billing, trust, admin
  apps/worker/                # queue, outbox, expiry, sync, mail, reconciliation
  packages/domain/            # state machines, policy, pure business rules
  packages/contracts/         # Zod schemas, DTOs, API types
  packages/db/                # schema, migrations, transactional repositories
  packages/ui/                # design tokens, accessible shared components
  packages/config/            # validated env, feature flags
  tests/e2e/                  # Playwright, role and financial flows
  tests/integration/          # real PostgreSQL + Redis, fake provider adapter
  infra/                      # compose, proxy, scripts, CI deploy configuration
```

Use dependency lockfile, supported versions verified from docs, no canary release without ADR. API responses stable, pagination keyset where appropriate. Never return DB entities directly; explicit allowlisted response projection by role. Errors structured `{code,message,requestId,fieldErrors?}`; no internal stack trace. HTTP statuses 400/401/403/404/409/422/429 as appropriate; avoid resource-existence leaks. OpenAPI generated or maintained and checked in CI. Request IDs propagated. Server validates payload and authorizes each command. Use shared date/money helpers, UTC storage, India/organization timezone formatting, integer paise; normalize search. No secrets in `NEXT_PUBLIC_*`, source control, build output or logs. Separate environments, provider sandbox keys, `.env.example` placeholders, validated startup config.

### 10.1 Conceptual service topology
```mermaid
flowchart LR
  U[Public / Creator / Business / Admin] --> W[Next web app and reverse proxy]
  W --> A[Express modular API]
  W --> S[Socket.IO authorized channels]
  S --> A
  A --> D[(PostgreSQL)]
  A --> R[(Redis)]
  A --> O[Private object storage]
  D --> Q[Outbox worker]
  R --> Q
  Q --> E[Email provider]
  Q --> M[Social adapters]
  A --> P[Payment adapter]
  P --> A
  Q --> P
```

## 11. Data model and constraints
All mutable entities have id, created_at, updated_at as appropriate; UUID or chosen ordered IDs; explicit foreign keys, ownership, status enums/check constraints. Ledger/audit/history append-only. Use schema migrations and integration tests, not schema push on prod. Indices include scope + status/date, unique external IDs and idempotency, keyset cursor. Avoid cascade delete of finance/legal records; deletion workflow anonymizes eligible records. This is a logical schema; Claude produces ERD, actual Prisma schema and reviewed SQL constraints in Phase 0/1.

| Group | Entities and critical attributes/constraints |
|---|---|
| Identity | User(email_normalized unique, status, age eligibility), Credential/IdentityProvider, Session(token hash, expires, revoked), Role, Permission, UserRole, Consent(version,purpose,granted_at,revoked), Block(owner,target,scope) |
| Organizations | Organization(type,legal/trade name,verification status), Membership(org,user,role,status unique), BrandWorkspace(org,slug unique within org), Invitation(token hash,expires), SpendLimit(member,period,max credits) |
| Creator | CreatorProfile(user unique,slug unique,display name,visibility,status,city,availability), CreatorCategory, CreatorLanguage, CreatorService(versioned prices and terms), PortfolioAsset(storage key,scan status,rights), SocialAccount(provider,external_id unique,encrypted token ref), MetricSnapshot(source,observed_at,metric schema), CreatorManagerGrant later |
| Discovery | Category(parent optional,slug,active), ServiceType, City, Language, SearchPreference, Shortlist(org,workspace), ShortlistItem(unique list/creator), RankingConfig(version,weights,effective_at), SearchEvent(minimal IDs,version) |
| Campaign | Campaign(org,workspace,status,brief version,budget,start/end), CampaignApplication(campaign,creator,version,status unique active pair), CampaignInvitation(link to proposal), CampaignStatusHistory |
| Connection | Proposal(org,workspace,creator,origin,brief,expires_at,status,charge_path), ProposalEvent(actor,transition,reason), Connection(org,creator,status; partial unique active), Conversation(connection or request scope), Participant(conversation,user/membership), Message(conversation,sender,client_msg_id unique scoped,body,created), Attachment, ContactGrant(scope,fields,recipient,expires/revoked), Quote(proposal,version unique,immutable terms), Agreement(project/quote,version), AgreementAcceptance(unique version/party) |
| Execution | Project(org,workspace,creator,agreement,status), Deliverable(project,due,status), Submission(deliverable,version,evidence), Approval(actor,version,decision), Amendment, ExternalPaymentAttestation, Review(unique project/rater), Dispute, Ticket, Evidence |
| Finance | CatalogVersion, Pack, Plan, Entitlement, Subscription(org/creator,provider_id,status,period), CreditAccount(org unique), CreditLot(account,source,units,expires,order), CreditReservation(proposal unique,lot,units,status), CreditEntry(account,lot,reservation,action,units,unique source ref), PaymentOrder(internal ref unique,provider order unique,amount_paise,currency,catalog version,status), PaymentEvent(provider,event_id unique,received,processed), PaymentFulfillment(payment_id unique), Refund, Invoice(unique approved number), CreditNote, ReconciliationRun, AdjustmentRequest(maker != checker) |
| Admin | VerificationRequest(subject,type,status,reviewer), VerificationEvidence(private), TrustSignal(source,confidence), ModerationCase, Appeal, StaffRole, AuditEvent(actor,scope,target,action,reason,correlation), FeatureFlag(version,rollout), PolicyVersion, PrivacyRequest, Notification, NotificationDelivery(dedupe unique), OutboxEvent(idempotency key), JobRun |

Separate personal/private fields in restricted tables or projection layer. Encryption in transit and for sensitive values at rest; token keys in secrets manager/env, rotate with documented procedure. Use unique `(provider, event_id)` and `(provider, payment_id)` for fulfillment; `proposal_id` unique reservation; active connection unique scoped relation; optimistic version on workflow objects. One service-credit unit per standard request; if future variable credits need multiple lots, introduce allocation rows and retain atomicity. Use generated ERD with real schema, add explain-plan benchmarks for discovery, ledger, admin list. Prevent IDOR on all join queries; use explicit org/workspace predicates rather than trusting IDs. Index `(status, expires_at)` for expiry workers and `(account_id, created_at,id)` for ledger.

## 12. API contract inventory
Prefix `/api/v1`; HTTP methods shown conceptually. Authentication/authorization, Zod input, response allowlists, pagination, idempotency and audit defined for every route. No generalized admin mutation endpoint. Commands use semantic endpoints rather than generic status PATCH. API docs include role, resource scope, status codes, request/response examples and side effects. Representative groups:

| Area | Endpoints / commands |
|---|---|
| Auth | POST `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/verify-email`, `/auth/password/reset`; GET `/me`; POST `/me/active-context` |
| Public | GET `/public/creators`, `/public/creators/:slug`, `/public/campaigns`, `/public/pricing`; POST `/public/link-intent` (signed entry) |
| Creator | GET/PATCH `/creator/profile`; POST `/creator/publish`, `/pause`; CRUD `/creator/services`, `/portfolio`; POST `/social/:provider/connect`, callback, disconnect, refresh; GET `/creator/requests` |
| Business | GET/PATCH `/organizations/:id`; `/workspaces`, `/members`, `/shortlists`; GET `/discovery/creators`; GET `/organizations/:id/requests`; POST `/requests` with idempotency |
| Requests | GET `/requests/:id`; POST `/requests/:id/accept`, `/counteroffer`, `/decline`, `/withdraw`, `/report`; GET `/connections`; POST `/connections/:id/close`, `/block` |
| Privacy & chat | POST `/connections/:id/contact-grants`, `/contact-grants/:id/revoke`; GET `/connections/:id/contact`; GET/POST `/conversations/:id/messages`; attachment initiate/complete/download; all scoped |
| Quotes/projects | POST `/requests/:id/quotes`; POST `/quotes/:id/offer`, `/accept`, `/reject`; GET `/projects`; POST `/projects/:id/confirm`, `/cancel-request`, `/complete`; `/deliverables/:id/submit`, `/approve`, `/request-revision`; external payment attest; review |
| Campaigns | CRUD drafts `/campaigns`; POST `/campaigns/:id/publish`, `/pause`, `/close`; `/campaigns/:id/applications`; application `/shortlist`, `/invite`, `/withdraw`, `/reject` |
| Credits | GET `/credits/balance`, `/credits/ledger`, `/credits/lots`; GET `/catalog/packs`; POST `/payment-orders` (server price), `/payment-orders/:id/verify`; GET `/payment-orders/:id`; POST `/webhooks/razorpay` raw-body verification; invoice download |
| Admin | GET `/admin/metrics`, `/admin/creators`, `/admin/businesses`, `/admin/requests`, `/admin/finance/ledger`; POST verification assign/approve/reject/appeal, suspension/reinstate, adjustment submit/approve/reject, price-version publish, moderation resolution, scoped exports |
| Platform | GET `/notifications`; POST mark read; POST `/privacy/export`, `/privacy/delete`; GET `/health/live`, `/health/ready` (no secrets); private metrics endpoint |

Example send request: `{creatorId,workspaceId,brief:{title,objective,deliverables:[{serviceType,quantity,platform}],compensation:{type,cashMinPaise,cashMaxPaise,currency,barterDescription},location,deliveryAt,usageRights,revisionLimit},entryToken?}`. Server derives organization from session and workspace scope; server computes charge reason and credit cost, expiry and status. Return `{id,status,expiresAt,chargePath,reservationId?,balanceSummary}`. Require `Idempotency-Key`. Input validation includes date ordering, integer bounds, allowed compensation fields, service eligibility, no HTML injection. Preflight cost preview is not authorization; recheck in transaction. For counteroffer require expected version, validated structured terms and qualification; return status/quote/connection. Error codes e.g. `INSUFFICIENT_CREDITS`, `REQUEST_EXPIRED`, `DUPLICATE_PENDING`, `CREATOR_UNAVAILABLE`, `VERSION_CONFLICT`, `FORBIDDEN_SCOPE`, `RATE_LIMITED`. Keep error copy user-friendly.

## 13. UI system and experience
Read original HTML brand source. Keep the original C mark and two-node connector, do not redraw/recolor unless brand owner supplies approved alternate. Palette: deep `#012AA6`, primary `#005BD6`, cyan `#01CFF0`; neutral `#F8FAFC #F1F5F9 #E2E8F0 #94A3B8 #475569 #1E293B #0F172A`; success `#16A34A`, warning `#F59E0B`, danger `#DC2626`. Space Grotesk display, Inter body, IBM Plex Mono numeric. Use solid primary blue with high-contrast text for CTA; cyan accents, not white text on bright cyan. Font self-hosting/license review; approved logo SVG/PNG from source asset if available, do not infer a vector from raster. Minimum mark size 24px; use 32px favicon and 512px app icon as original suggests; light background plate for dark contexts; test WCAG 2.2 AA contrast, focus rings and screen reader semantics. Status labels never color only. Clean modern creator-focused, not overloaded generic admin template. Shared components: app shell, creator card, filter drawer, media upload, verified badge with explanatory tooltip, profile completeness, rate card, proposal timeline, quote card, credit balance & reservation, notification center, data table, empty/loading/error/permission denied, confirmation dialog, accessible modal, responsive charts. Skeletons, no fake numbers; all charts from real data or clearly labeled development fixtures. Mobile-first creator inbox and portfolio; business responsive; admin dense desktop with mobile fallback. Minimize layout shifts, lazy load portfolio, image optimization. Test 360/390/768/1024/1440 widths, keyboard, focus, reduced motion, slow network and dark/light contrast if dark mode released. Brand motion subtle. Primary CTA wording “Request collaboration” / “Send request”; show paid/free explanation before submission. Consistent credit terms: available, reserved, consumed, returned; “returned” not cash refund. Error and empty states give next action. Never embed contact secrets in hidden HTML.

## 14. Security, compliance, data governance and reliability
Threat model: account takeover, broken object-level access, malicious media, duplicate payment webhook, replay, racing credit reservation, spam, scraping, impersonation, fraudulent metrics, staff abuse, lost tokens, privacy exposure, tenant crossover, unauthorized room joins, export leakage, dependency compromise. Use server RBAC + resource checks; MFA for admins, step-up sensitive actions, hashed passwords via vetted library (Argon2id/bcrypt parameters benchmarked), secure HTTP-only same-site cookies, CSRF protection, login rate limits, email verification, session rotation/revocation. OAuth state and redirect protections. Validate input, parameterize queries, escape content, CSP, security headers, sanitize safe rich text, deny active content, file MIME/size check and malware scanning, signed object URLs. No secrets in logs; redact PII and tokens. Limit proposal rates per org, per creator, free link abuse, verified business only, cap pending requests and notify fatigue. Captcha/risk challenge only when needed, not invisible bot attacks. Review dependency vulnerabilities and licenses; pin trusted packages.

India-specific R&D/legal gates: DPDP Act/rules applicable commencement dates, notice/consent, access/correction/erasure/grievance, retention and breach handling, children restrictions; initial 18+ policy and age eligibility workflow; ASCI influencer material connection disclosures and regulated categories; GST treatment of credits/subscription/refunds and invoice/credit notes; consumer terms, cancellation and dispute policies; trademark/domain clearance; content licensing, publicity rights, AI-generated content disclosures where applicable. Legal/CA sign-off required before public paid launch; verify current law using primary sources, no claim of compliance solely based on code. Escrow or payout only after regulatory/payment provider approval, legal/tax model and risk assessment; no holding creator funds at MVP. Review marketplace operator tax implications even if direct payments, not assume exemption. Data processing agreements and provider terms for every vendor. Data export subject to identity verification and authorization; time-bound signed export. Deletion flow removes eligible data, revokes tokens, invalidates public caches and preserves statutory records only where required with restricted access. Maintain retention table with legal basis, owner, period and deletion job. Incident playbook: contain, preserve necessary evidence, assess, notify as legally required, rotate secrets, restore, postmortem. No PII sent to AI tools without approved safeguards/consent.

Reliability goals (proposed, load-test): search API p95 <500ms at 10K profiles with realistic indexed filters; typical authenticated read p95 <800ms; financial mutations p95 <1s excluding provider latency; audit list handles 100K rows; page performance measured on target low-cost Android/network. Availability target 99.5% pilot (not guarantee); RPO <=24h and RTO <=4h initially after restore drill; consider WAL/PITR for credit data before scaling. Track HTTP latency/errors, DB pool, queue lag, webhook age, ledger mismatches, notification failures, storage scan backlog, social sync quota. Alert for negative balances, orphan reservations, duplicate fulfillment, failed reconciliation, backup failure and abnormal staff access. Graceful degradation: social stale metrics, email retry, search fallback, payment pending not false success. Logs structured and privacy-safe; dashboards scoped; Sentry or equivalent with PII scrubbing. Health endpoints readiness/liveness; production debug disabled.

## 15. QA, acceptance and release gates
Test layers: unit for policy and state transitions; integration with real Postgres/Redis and fake provider; contract tests for schemas/provider adapters; Playwright role journeys; visual/accessibility checks; concurrency and fault injection; security negative tests; load; manual UAT. Use seeded fictional accounts for creator, verified business A, business B, finance and trust staff, restricted admin. Seed never runs on production. Required regression suite IDs in `docs/ACCEPTANCE.md`. Test expected success AND denied/error cases. No passing claim without executed output. If external sandbox unavailable mark BLOCKED and record evidence; fixture tests cannot establish real provider approval.

Quality gates before merge: format/lint/typecheck, unit/integration, migrations clean from empty DB and upgrade path tested, contract diff, targeted E2E, secret scan, dependency review, accessibility, permission review, audit check, docs updated. CI reports. Before beta: restore drill, negative tenant access, race test, duplicate webhook, provider sandbox, moderation and privacy workflow, business user pilot, creator user pilot, incident runbook. Before live paid launch: merchant activation for platform fees, signed-off tax/terms/privacy, production secrets, staging UAT, approved catalog, real provider test with founder authorization, reconciliation and rollback readiness. Do not claim done when only screen renders. No silent disabling tests.

## 16. R&D plan and evidence management
Every spike starts with a hypothesis, primary sources, test environment, privacy/cost boundary, acceptance criteria, timebox and fallback. Output in `docs/research/RND-<id>.md`: date, owner, question, source URLs and access date, exact supported capabilities, experimental steps and sanitized results, constraints, cost, risks, recommendation, decision status and follow-up. Distinguish documentation verified from sandbox validated and production approved. No assumptions presented as confirmed capabilities. R&D can be delegated to Claude agents but final decisions tracked. Research matrix in `docs/RESEARCH.md` covers competitive tests, pricing interviews, social, provider, infra, legal, accessibility and ranking. Founder review at phase gates. Use test accounts and explicit consent, no scraping or spam. R&D must not be a perpetual blocker; fallbacks available except financial/security/legal gates.

## 17. Development roadmap and acceptance gates
| Phase | Indicative window | Deliverable | Gate |
|---|---|---|---|
| 0 | Week 1 | Repo audit, scope freeze, ADRs, research, UX map, schema/permission design, CI/local setup | Architecture and billing rules founder-reviewed; risks tracked |
| 1 | Weeks 2–3 | Auth, roles, org, creator onboarding, admin verification, public profile, manual social proof | Creator publish/pause, tenant isolation, admin audit |
| 2 | Weeks 4–5 | Search, rate cards, shortlists, direct request draft/inbox, free Link path | Brand finds creator and sends valid request; privacy and duplicate tests |
| 3 | Weeks 6–8 | Credit catalog, ledger/expiry, fake + sandbox payment, chat, counteroffers, consent contact, mutual agreement, admin finance/support | End-to-end sandbox; races and replay pass; private pilot |
| 4 | Weeks 9–11 | Campaign marketplace, application invite, full projects/deliverables, calendar, media kit, reviews | Campaign and project UAT; measured response and activation |
| 5 | Weeks 12–14 | Business plans, team scopes, reports, analytics, CRM, ranking improvements | Verified entitlement/reconciliation; pricing pilot evidence |
| 6 | Weeks 15–16+ | Creator Pro/boost only if demand, hardening, backups, legal/paid-launch review | Production readiness checklist; founder approval |
| Later | evidence-led | Agency multi-brand, talent managers, optional payment protection, native apps, network, AI | separate ADR/legal and market validation |

No escrow before approval. P0 release scope only: public profiles + discovery, onboarding and manual proof, business verification, protected credit packs (sandbox until approval), direct requests and Link inbound, accepted chat, counteroffers, consent share, minimal mutual agreement/project record, Super Admin verification/ledger/support/privacy/audit, email notifications and security. P1 open campaigns, full execution and subscriptions are conditional on pilot. For a single developer, 16 weeks may require narrower scope or longer timeline; update capacity plan, not quality gates. Keep each pull request small and vertical. Build actual backend and UI simultaneously per feature. Use feature flags default off for immature functions; no dead links pretending working.

## 18. Go-to-market, KPIs and experiments
Start city-specific, not nationwide. Recruit opt-in Bengali/English creator cohort with categories food, lifestyle, fashion, entertainment, UGC. Interview 20 creators and 20 businesses as proposed first sample; run 5–10 paid/managed pilot campaigns with consent; gather actual rates, response time, budget fit and support cost. Creator link sharing organic growth; partner referrals after genuine activation; local college creator networks; agency outreach; cross-sell GrindX services only with appropriate consent. Build local SEO pages only with enough real profiles and useful content. No paid ad scaling until activation, conversion and repeat purchase evidence. Offer 3 intro credits once, anti-Sybil eligibility; measure paid conversion after free credits. Compare protected-credit prices, one-off pack vs subscription interest; disclose pilot terms and do not manipulate acceptance. Track free Link vs discovery requests, cannibalization, qualified replies, repeat connections, retention and unit margins.

| KPI | 90-day proposed target | Six-month stretch |
|---|---:|---:|
| Verified creator profiles | 300 | 2,000 |
| Monthly active businesses | 50 | 400 |
| Monthly paying businesses | 25 | 200 |
| Valid response rate (accept/counter/decline / matured eligible sent requests) | 60% | 80% |
| Median first response among responses (also report no-response %) | <24h | <12h |
| Qualified connections / matured sent requests | baseline from pilot | improve cohort |
| Confirmed deals / connected requests (matured cohort) | 30% | 40% |
| Repeat purchase among prior paying businesses | 25% | 40% |
| Monthly credit pack billings | ₹20K | ₹1.5L+ |
| Reported collaboration disputes / confirmed collaborations | <5% | <2% |

Define windows and denominators in analytics dictionary, exclude test accounts. Do not confuse response with acceptance. North-star monthly mutually confirmed collaborations, deduplicated by project id; track completion separately. Metrics are proposed operating goals, not guarantees. Weekly founder review: supply activation, demand conversion, liquidity by city/niche, rejected reason, credit returns/consumed, CAC, cost to verify, support hours, creator satisfaction, brand repeat, incidents. Add new city only when pilot cohort meets practical liquidity and paid retention thresholds over several weeks, with founder sign-off.

## 19. Deployment and operational handover
Local Docker Compose with web/API/worker/Postgres/Redis/object storage or test adapters; documented commands and fake provider. Staging separate DB/secrets/bucket/email sandbox and Razorpay test; production approved credentials only, network restrictions, TLS reverse proxy, DB not publicly exposed, least-privilege deploy user, firewall, backups encrypted/offsite. CI checks and artifact build, staged migration dry run, reviewed deploy manifest, health/smoke tests, rollback strategy (backward-compatible expand/contract migrations; never drop data during rollback). Maintenance windows for risky migrations with explicit approval. Record Git SHA, migration version, feature flags and release notes. Monitor error rates and ledger reconciliation after deploy. RPO/RTO tested; document restore commands in isolated environment. Runbooks for payment stuck, replay, expiry, social disconnect, data requests, spam, outage, rollback and compromised token. Never execute prod writes or real payments from Claude automatically. Cost estimates R&D based on actual hosting/API quotes and expected traffic; budget alerts; avoid enterprise services before evidence. All long-term docs stored in Git, not chat memory alone.

## 20. Definition of done and Claude handoff
For each backlog item: acceptance criteria and scope agreed, design/permission impact analyzed, schema and migrations reviewed, implementation real and integrated, tests executed with evidence, no unresolved critical security/financial issue, UI accessible and states handled, docs/API updated, feature flags/rollback considered, PR summary with changed files and risks. Maintain `docs/STATUS.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`, `docs/ACCEPTANCE.md`, `docs/RESEARCH.md`, `docs/adr/`, `docs/research/`, `docs/runbooks/`. After each session update actual status and next task; never mark untested work complete. Use skills for repeated workflows, agents for focused research/review, human approval for consequential operations. Do not spend entire context writing plans after baseline; implement one slice and show evidence, then continue. If tool or provider missing, note exact blocker, build safe adapter/fixture and test available parts. The founder owns product/pricing changes. Final handover must include running app, migrations, test reports, setup docs, admin provisioning, provider approval state, operational procedures, known issues and next milestone.

## 21. Source provenance
Internal source: `source/creefi-prd.pdf` (V1.0 August 2026, 11 physical pages; especially pp. 2–4 core concept, pp. 6–9 roles/flows/entities/revenue, pp. 10–11 architecture/roadmap/risks); `source/creefi-brand-guidelines.html` (logo rules, palette, type, graphic language). V2 recommendations incorporate founder conversation on direct project requests and creator hub, protected credits, free Link, revenue streams and lean India-first launch. Proposed additions, not original PRD facts. External technical references inspected for this plan (10 Dec 2026): Claude Code Skills https://code.claude.com/docs/en/skills ; Subagents https://code.claude.com/docs/en/sub-agents ; Next.js support policy https://nextjs.org/support-policy ; Meta official Instagram API collection https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api ; Google YouTube Data API https://developers.google.com/youtube/data/getting-started ; Razorpay webhook validation https://razorpay.com/docs/webhooks/validate-test . These establish documentation-level constraints, not actual account approvals. Reverify versions, scopes, quotas, pricing and laws during implementation; legal and merchant approval outstanding. No codebase was supplied, no software deployed or tested in this planning package.
