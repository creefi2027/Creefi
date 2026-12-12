# Implementation status

Read this first in every session, then `docs/PHASE0_REPORT.md`. Never mark untested work complete.

## Current position (2026-12-13)
- **Governing rules:** repo-root `CLAUDE.md`, amended by the founder decisions of 2026-12-11 (Section 12,
  `docs/DECISIONS.md`, ADR-0001…0006). Protected credits are the live rule: locked on send, charged on accept,
  a counteroffer keeps the credit locked (ADR-0006). Auto-share and escrow are off at launch (Q4).
- **Version control:** git at the monorepo root → `github.com/GrindX-Technologies/creefi` (Q5).
  Working branch `feat/founder-decisions-portal-completion`.
- **Prices:** live owner-edited catalogue (`PricingConfig`, admin Pricing tab, public `GET /api/pricing`) — Q6.
- **Portals:** brand, creator and admin portals are feature-complete for launch scope; see the 2026-12-13 log
  and `docs/BACKLOG.md` C02/C05–C09 for what is still open.
- **Hosting:** web on Vercel (`creefi.vercel.app`), API on Render (blueprint `render.yaml`, not yet created),
  DB on MongoDB Atlas (`creefi` database: indexes and config singletons only — no sample or seed data).
- **Next task:** C06 (register the Instagram and Google OAuth apps — needs founder accounts), then C05
  featured placement. Remaining founder clarifications (D01/D05/legal) are pending.

## Verified baseline (2026-12-10, Node 22.19.0)
| Check | Command | Result |
|---|---|---|
| API tests | `cd apps/api && npx vitest run` | 12 files / 264 tests passed |
| API types | `cd apps/api && npx tsc --noEmit` | exit 0 |
| Web types | `npm run typecheck` (root) | exit 0 (after fix below) |
| Web build | `cd apps/web && npx next build` | exit 0 (noisy prerender fetch errors, API not running) |

## Session log

### 2026-12-10 — Phase 0 audit
- Branch/SHA: n/a (no git).
- Backlog: A00.
- Changes:
  - Added `docs/` (MASTER_PLAN, DECISIONS, BACKLOG, ACCEPTANCE, RESEARCH copied verbatim from the V2 kit;
    `docs/kit/` holds kit README, START_CLAUDE, proposed CLAUDE.md, initial STATUS).
  - Added `source/` (byte-identical copies of `creefi-prd.pdf`, `creefi-brand-guidelines.html`; root copies kept
    because V1 `CLAUDE.md` references them there).
  - Added `docs/PHASE0_REPORT.md`, `docs/adr/0001-*`, `docs/adr/0002-*`, this file.
  - `apps/web/package.json`: added `typecheck` script (root `npm run typecheck` was failing: missing script).
  - Added root `.gitignore` (env files, build output; keeps `packages/shared-types/dist`, which apps import).
- Tests run: see baseline table. No domain code changed.
- Blockers: Q1–Q6. Kit's `.claude/skills/creefi-*` and `.claude/agents/*` were not in the upload.
- Known issues: no CI, no E2E/UI tests, no OpenAPI, `next build` prerender fetch noise.
- **Next task:** once Q2/Q3 are answered → A11 protected credit ledger on Mongo behind `PROTECTED_CREDITS` flag
  (ADR-0002). If Q5 approved → initialise git first and commit the baseline.

## Session log template
- Date / Git branch & SHA:
- Backlog ID / objective:
- Actual changes and files:
- Tests executed (command, exit code, result):
- Research evidence and decision updates:
- Blockers, known risks, untested paths:
- Next task:

### 2026-12-10 — session 2: V2 protected credits, agents, R&D, reviews, local deployment
- Branch/SHA: n/a (no git yet — Q5). Baseline backup: `.backups/phase0-baseline-2026-12-10.tar.gz`.
- Backlog: A11, A13 (partial), A17 (partial), A02 (partial), R04/R05/R07/R12/R14, B01.
- Agents & skills: `.claude/agents/creefi-{architect,backend-engineer,frontend-engineer,finance-reviewer,security-reviewer,qa-engineer,rnd-researcher}.md`;
  `.claude/skills/creefi-{plan-slice,credit-ledger,confidentiality,session-close}`. Harness loaded both (confirmed).
- Built (behind flags, ADR-0003): protected credits (reserve/consume/release/expire), idempotent send, structured
  counteroffer, withdraw, free repeat requests, duplicate-pending guard, DB-time deadlines, expiry worker + script,
  ledger reconciliation (service, admin endpoint, admin panel), auto-share/escrow/outreach kill switches, `/api/features`.
  Web: request modal with client-minted Idempotency-Key, brand & creator proposal pages (labels, deadlines,
  counteroffer card, withdraw), credits page (available vs reserved, movement labels), admin reconciliation panel.
- Fixed bugs: payment retry after `payment.failed` granted 0 credits (R07-G1); revoked contact fields resurrected on
  re-share (security HIGH); plus the review lows/mediums listed in BACKLOG.
- Tests: `cd apps/api && npx vitest run` → 13 files / **299 passed**. `npm run typecheck` → 0. Web build → 0.
  `bash scripts/deploy/preflight.sh` → PASSED. Live smoke `node scripts/dev/smoke.mjs` → all checks passed.
- Running locally (managed background processes): mongod rs :27027, API (compiled dist) :4000, web (next start) :3300.
  See docs/runbooks/local-dev.md. Remote deployment NOT done — templates in `infra/`, runbook docs/runbooks/deploy.md.
- Blockers / founder decisions: Q1–Q6 (PHASE0_REPORT §5), C03 contact-scope question, B10 Next.js upgrade sign-off,
  legal/CA (R12, B09), Meta App Review (R04).
- Untested: browser-click UI tests (no Playwright yet), real Razorpay sandbox webhook round-trip, 72 h worker timing,
  load (T38), all `infra/` templates.
- **Next task:** initialise git (Q5) and CI running preflight; then B02–B04 payment hardening before any live keys;
  then C01 Connection model; Playwright journeys for the three portals.

### 2026-12-10 — session 3: full UI revamp (liquid glass, brand mark, motif animations)
- Brand asset: founder-supplied mark stored at `source/brand/creefi-mark-original-4096.png`; transparent web sizes
  (32–1024 px) generated by `node scripts/brand/make-logo-assets.mjs` (dependency-free; white→alpha only, mark not
  redrawn or recoloured). App icons: `apps/web/app/icon.png`, `apple-icon.png` (default Next favicon removed).
- Design system (apps/web/app/globals.css "liquid-glass system"): palette backgrounds (`bg-ocean`, `bg-mist`,
  `bg-ice`), glass surfaces (`glass`, `glass-dark`, `glass-plate` = light plate for the mark on dark per brand guide),
  `liquid-rim`, `glass-sheen`, `btn-liquid`, motif animations, global reduced-motion + no-backdrop-filter fallbacks.
- Components (apps/web/components/brand): BrandMark, ShapeDivider (connector/arc/liquid), ConnectorScene (hero:
  node · connector · direction), NetworkBackdrop, PageHero, SectionHeading, Reveal (CSS scroll-driven; content
  is visible without JS/animation — a JS-gated version hid whole sections and was replaced after screenshots).
- Rebuilt: header (floating glass), footer, PortalShell, LegalPage, home, chat; agents rebuilt directory, creator
  profile, how-it-works, pricing, trust, verification, about, login, signup, forgot-password, contact.
  Copy about credits/auto-share now follows `GET /api/features` everywhere it appears.
- Verified: typecheck 0; `next build` 0; all 13 public pages + icons 200; headless-Chrome screenshots at 1440 px and
  true 390 px (iframe) for home, directory, pricing, how-it-works, login; signed-in /client/* and /admin via CDP;
  live smoke 33/33. Not done: Lighthouse/axe audit, Safari/Firefox visual check, ESLint (config fails to load —
  `eslint/config` not exported by installed ESLint 8.57; pre-existing).
- **Revision (same day, founder feedback "too much blue"):** moved to a premium-minimal light system — white/mist
  canvas with a faint dot texture (`bg-hero`), hairline glass, brand blue only for CTAs, icons, the accent word and
  the connector animation; primary button is solid #012AA6→#005BD6 (fixes white-on-cyan contrast); semibold
  headings; footer, portals, auth panels and all mid-page bands light. Copy that contradicted live flags fixed
  (trust: escrow-dependent dispute text; how-it-works: creator-outreach text). Verified with desktop, true-390 px and
  signed-in screenshots; 14 public pages 200; smoke 33/33.

### 2026-12-10 — session 3b: 21st.dev component pass
- 21st.dev MCP connected at user scope (`claude mcp add ... 21st`). Its tools load at session start, so this session
  used them over HTTP. The free tier allows **2 component fetches per day**; both were used: Magic UI *Animated
  Beam* and *Border Beam*. Both were hand-ported, not installed with the `shadcn add` URL, so no API key sits in the
  repo.
- New `apps/web/components/magic/`:
  - `AnimatedBeam` (brand colours, deterministic duration, static path under reduced motion)
  - `BorderBeam` (CSS in globals.css; hidden without `offset-path: rect()` or under reduced motion; clipped so it
    cannot widen the page)
  - `SpotlightCard` (pointer-follow glow; no layout change)
  - `Marquee` (accessible first copy, aria-hidden duplicate with links out of tab order, pause on hover/focus plus a
    visible pause button for WCAG 2.2.2, wraps statically under reduced motion)
  - `ConnectBeams` (brand → Creefi → creator diagram, dashed return beam = contact only on grant; text legend is
    flag-aware and carries the meaning)
- Home:
  - border beam on the hero search
  - new "Why Creefi" bento: tiers derived from data, fair ranking, flag-aware credit rule, verification/GST/DPDP.
    Each claim was checked against the API (invoicing service, verification queue, ConsentRecord).
  - the how-it-works band is now the ConnectBeams diagram
  - category chips are now the marquee
- Pricing: border beam on the "Most chosen" pack.
- Verified:
  - `tsc` 0; `next build` 0
  - headless-Chrome screenshots at 1440 and 390 px with no console errors
  - 9 public pages at 390 px: scrollWidth = 390. The first pass found /pricing at 454 from the beam; fixed.
  - smoke 33/33

## Update 2026-12-10 (session 3c — v4 corporate site, loaders, Fernly-style dashboards)
- **Public site v4 (corporate-premium)**: dark navy heroes on every page (`.bg-hero` with grid, glows and orbit
  vectors), floating liquid-glass header on scroll (hero / glass / solid modes, constant 76 px), alternating
  white / ice / tint / navy bands, navy footer, category and assurance marquees. ShapeDivider removed.
- **Fonts (D19, needs founder approval)**: Inter for headings and numbers, Space Grotesk for the wordmark only.
  This deviates from CLAUDE.md §7, which still says Space Grotesk headings + IBM Plex Mono numbers.
- **Loading**: `app/loading.tsx` (brand loader: Creefi mark on plate, counter-rotating orbit rings, dashed
  connector; pure CSS, reduced-motion safe, `role=status`); `RouteProgress` gradient bar in the root layout;
  in-shell skeletons at `app/{client,creator,admin,chat}/loading.tsx`.
- **Portals rebuilt on the Fernly dashboard system** (from the supplied 21st.dev prompt), adapted rather than
  pasted:
  - framer-motion instead of `motion`. No new dependencies.
  - none of Fernly's sample people, tasks or projects (Rule 10)
  - its upsell / locked views and theme toggle are not used
  - `DashboardShell` is mounted in each portal layout, so the chrome stays put while a page loads. It contains:
    - a sidebar with grouped nav and an animated active rail
    - a sticky top bar with directory search, a live "needs your attention" tray and an account menu
    - a phone tab bar with a "More" sheet
  - Admin sections are deep-linkable (`/admin?tab=ledger#console`).
  - Widgets:
    - StatCard (gradient hero, CountUp, rotating arrow)
    - two-part Bars with a focusable tooltip
    - segmented Gauge
    - rolling-digit ResponseClock, a live countdown to the nearest response deadline
    - Seg-filtered ProposalFeed, Pipeline, PersonRow, RiseTitle, Magnetic
  - Dashboards are wired to the real API:
    - Brand: wallet, proposals and per-status totals.
    - Creator: /profile, /proposals/inbox and /reveals. This **replaces hardcoded figures the previous creator
      dashboard shipped** ("6,850", "3 new", "Auto-share On" — a Rule 10 violation).
    - Admin: queue, ledger, disputes and reconciliation.
- **Fixes along the way**:
  - admin ledger showed reserve/consume as credits *in*; they now show as outflows
  - Credits page heading is flag-aware (protected credits vs charge-on-send)
  - chat now renders inside the portal shell
- **Verified**:
  - `tsc` 0, `next build` 0, smoke 33/33
  - screenshots at 1440 and 390 px for all public pages and all portal pages; scrollWidth = viewport everywhere.
    The first 390 px pass found the dashboards at 701 px; fixed with `min-w-0` on panels.
  - no console errors
- **Ops note**: `/api/auth/login` allows 20 attempts per 15 min per IP, in memory. Heavy local test runs trip it;
  restart the API to clear it.
- **Next**: founder sign-off on D19; optional portal dark mode; per-item read state for the attention tray (needs
  an API model).

## Update 2026-12-10 (session 3d — v6 "sky" marketing pass)

Founder asked for a more striking hero, using Fiverr's look and FundingPips' layout as references, with curved cards for the blue sections. All art is original SVG. Nothing was copied from either site, and the pages show no made-up ratings or testimonials.

- **Header:** a floating white pill (`.site-header-bar`, rounded-2xl). It narrows to `max-w-6xl` glass once you scroll. Primary button is `.btn-navy` (`--ink-navy #0b1f52`).
- **Heroes:** the home page and `PageHero` sub-pages now use a light `.bg-sky` hero with a large navy headline. The 3D crystal art is `components/brand/SkyCrystals.tsx`: a prism with the Creefi channel cut into it, plus orbit, gems and a brand→creator "current" line. The home hero also has:
  - floating "Brief accepted" and masked creator cards (the creator is the real spotlight creator);
  - a `card-3d` "0%" card, shown only at sm–md and xl and up;
  - a stats row with icons and a live "N creators listed now" link.
- **Home sections:**
  - "Hire on your terms": three `.illo-card` cards.
  - "How it works": three columns with `.step-pill` steps and check pills. "Counter with terms" only appears when `flags.protectedCredits` is on, because V1 has no counteroffer.
  - The navy bands (ConnectBeams, ticker, the middle bands on inner pages, the footer, the creators/[id] hero, the auth asides) are now inset `.band-card` cards with rounded corners. The auth asides start below the pill header.
- **Loading screen:** `app/loading.tsx` is now light (sky background, BrandLoader `tone="light"`).
- **Fonts:** D19 approved; CLAUDE.md §7 updated (Inter everywhere, Space Grotesk for the wordmark only).
- **Verified:**
  - tsc and next build pass.
  - Smoke test 33/33.
  - Screenshots checked at 1440, 1024 and 390 (home, login, directory, pricing, creators/[id]).
  - At 390, every public page has scrollWidth 390, so there is no sideways scroll on phones.

## Update 2026-12-10 (session 3e — v7 glass hub, animated cards, channel section)

Founder feedback: the prism "bar" in the hero didn't suit Creefi; the "Hire on your terms" cards should animate; and the "channel" section needed a better layout and padding.

- **Hero art.** `components/brand/GlassChannel.tsx` replaces the prism, and `SkyCrystals.tsx` has been deleted. The new art is:
  - a frosted-glass hub showing the Creefi mark and a "Contact gated" chip, with a rotating rim light;
  - five tier orbit rings on the PRD colour ramp (light nano → dark mega);
  - niche bubbles orbiting the hub;
  - a brief "current" running brand → hub → creator, and a dashed return path to show that contact comes back only when the creator grants it.

  The `compact` variant is used by `PageHero` on all sub-pages. The hero's floating cards are now glass (`.glass-soft`). On phones the masked creator card sits below the art instead of on top of it. The 3D "0%" card was taken out of the hero; it still appears in "How it works".
- **"Hire on your terms".** `components/home/TermsIllos.tsx` has three framer-motion illustrations. They animate only while on screen and hold a still frame under reduced motion.
  - Tier: the selector steps through all five tiers, with an OAuth "sync" dot, a follower meter and the tier range. Mid was missing from the old static version.
  - Niche: three slots cycle through all 12 categories, with a "Max 3" tag and a niche + city label.
  - Contact: cycles gated → phone shared → phone + email → revoked, with a lock that opens and branch lines that light up.
- **Channel section.** `ConnectBeams` is now two columns: the heading, step cards and CTA on the left; the beam diagram on the right.
  - The steps autoplay every 4.5 s with a progress rail, and can be clicked.
  - The diagram highlights the nodes for the active step and shows a "Step 0X" chip. On step 3 it brightens the dashed return path and shows a lock on the hub.
  - Section padding moved to `px-5 sm:px-8 lg:px-12`.
- **CSS.** New classes in the v7 block of `globals.css`: `.gch-*`, `.glass-soft`, `.chan-step` / `.chan-bar` / `.chan-node`. All motion sits behind `prefers-reduced-motion: no-preference`.
- **Verified:**
  - tsc and next build pass.
  - Smoke test 33/33.
  - Screenshots checked at 1440, 1024 and 390 (home sections, pricing hero).

## Update 2026-12-10 (session 3f — v8 per-page hero art)

The founder asked for each inner page's hero art to fit that page's content, instead of the same art everywhere. `PageHero` now takes `art`, rendered by `components/brand/HeroArt.tsx`. Every scene uses glass vectors and is decorative (`aria-hidden`).

| Page | Scene | Animation |
|---|---|---|
| directory | masked profile deck | Filter chips and tier badge cycle together; a magnifier sweeps; contact rows shimmer but stay masked. |
| how-it-works | glass "toll road" | A credit coin travels Brief → gate → Chat and waits until the gate lifts at "Creator decides". |
| pricing | credit slot | A coin flips into a "1 credit sends 1 proposal" slot, next to a coin stack and a "0% on the deal" gauge with a rim light; the bottom tag cycles. |
| trust | glass vault shield | Requests from outside hit the shield and bounce off; a scan line sweeps; a "Creator only" contact card holds masked rows. |
| verification | Pro Creator seal | Audit scan ring; checklist (documents → engagement audit → badge) ticks in turn, matching the page's three steps. |
| about | network rooted at a West Bengal origin node | Links grow out to Tier-2/3 outposts. |
| contact | message bubbles | Your message, a reply from a person, then a typing indicator, with a paper plane on a loop. |

- No scene claims anything the page copy doesn't: no made-up stats or city lists.
- Motion: CSS in the v8 block of `globals.css`, behind `prefers-reduced-motion: no-preference`. SMIL motion sits in `.ha-smil` with a `.ha-still` static twin.
- The art is shown from the `lg` breakpoint up, as before.
- Verified: tsc and build pass; all 8 public routes return 200; smoke test 33/33; screenshots of all 7 heroes checked at 1440.

## Session log — 2026-12-11 (founder decisions applied, portal completion)
- Branch: `feat/founder-decisions-portal-completion`. Commits `7021ef9` … `5d13d64`.
- **Decisions recorded** (`7021ef9`): Q1–Q6, B10, C03 → `docs/DECISIONS.md`, ADR-0004/0005/0006, CLAUDE.md §12.
- **Next.js 16 / React 19** (`cd2bfef`): async request APIs, `proxy.ts`, `useActionState`, react-hooks v7 rules.
- **ADR-0006 counteroffer** (`5b70032`): `countered` status; the credit stays reserved; brand accepts (consumes,
  chat unlocks) or declines (releases) via `/api/proposals/:id/counter/accept|decline`; counter deadline on DB time.
- **Flake C04 fixed** (`73bd193`).
- **Live pricing** (`91b9461`): seed catalogue (4 packs, 3 plans, escrow fee); every page reads the live
  catalogue; the admin editor supports any number of packs and a "popular" flag (fixed a bug that dropped
  packs outside starter/growth/scale).
- **API portal completion** (`3d15805`): brand profile + outreach opt-in (D03), brand directory for creators,
  creator's own contact requests, brand declines a request, thread lists, KYC documents in GridFS (magic-byte
  type check, 5 MB cap, audited admin view), OAuth authorize URLs with state, change password, data export,
  account deletion (credits returned, gated fields purged, reveals revoked, KYC erased).
- **Web portal completion** (`5d13d64`): brand Settings / Creator requests / Messages; creator Brands / Messages /
  Settings (connected accounts, Pro badge + KYC, account); admin KYC viewer; account export and deletion on
  every role.
- **Tests:** API `npx vitest run` → 330/330 passed; web `tsc --noEmit` and `eslint .` clean; `next build` exit 0;
  `node scripts/dev/smoke.mjs` → 36/36 against the running stack. Logged-in screenshots of the six new pages
  checked at 1440.
- **Untested paths:** real Instagram/YouTube OAuth exchange (needs live apps, C06); KYC upload through a real
  browser file picker (covered by API tests and server action only).

## Session log — 2026-12-12 (real photography)
- 18 Pexels photos (Pexels License: free commercial use, no attribution) in `apps/web/public/photos`,
  registered with alt text, focal point and source URL in `apps/web/lib/photos.ts` (the licence record).
- Home: category tiles are photo cards; the brand/creator CTA cards carry photos. About, How it works and
  Verification use `components/brand/PhotoFrame.tsx` — photo + floating glass chips + light sweep (reduced-motion safe).
- Rule: chips describe how Creefi works, never the person pictured; no stock face gets a name, quote or badge.
- Images served via next/image as AVIF/WebP (`next.config.mjs` formats). Unsplash was not used: its download
  endpoint is bot-gated. Verified: tsc, eslint, next build; screenshots at 1440 and 390.

## Session log — 2026-12-13 (portal gaps closed)
- **Atlas:** `sample_mflix` dropped at the founder's request; only the `creefi` database remains.
- **Creator contact details:** `PATCH /api/profile/contact` + "Private contact details" card on the profile page.
  Before this, phone/email could only come from the seed script, so a real creator had nothing to share.
- **Share on both thread types:** the chat page now carries a share/revoke panel for the creator (proposal and
  creator-initiated threads) and shows the brand what has been shared. `shareContactAction` routes by thread type.
- **Rate limits (Section 6.6):** the in-memory env limiter is replaced by a MongoDB-backed limiter reading the
  admin-edited `RateLimitConfig`; counts the brand's own proposals in a rolling window (survives restarts).
  Admin "Limits" tab. First Rule 13 test now exists (blocked send: no credit moved, no Proposal).
- **Accounts (admin):** lookup by sign-in email/role, single-use 30-min reset link (SHA-256 stored, token in the
  URL fragment), suspend/reactivate with a reason. `/reset-password` page. Reset ends older sessions.
- **Auth limiter:** per-IP limit raised to 300/15 min (all web traffic shares Vercel egress IPs) plus a per-account
  limit of 10 failed logins/15 min.
- **Subscriptions:** brands could not subscribe at all (no UI called checkout). Credits page now has a Monthly plans
  section with current-plan status; plans lapse at `renewsAt` (expiry worker) and can be renewed.
- **Evidence:** API 367/367 (vitest, 4 new files), web tsc + eslint clean, `next build` OK, smoke 36/36,
  screenshots of chat panel, profile contact card, admin Accounts, brand plans.
- **Founder decisions still open:** featured placement buyer (C05), deals/reviews/disputes without escrow (C08),
  email provider (C07), KYC storage off Atlas, Vercel Pro before commercial launch.
