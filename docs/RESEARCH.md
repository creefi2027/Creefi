# R&D register and evidence protocol

Every result: research ID, owner/date, hypothesis, sources/URLs and access date, plan limits, sandbox or fixture setup, actual sanitized outputs, cost estimate, risk, fallback, ADR recommendation, status (TODO / DOC_VERIFIED / SANDBOX_VALIDATED / PROD_APPROVED / BLOCKED). Never treat docs or mock as live approval. No private data scraping, no unapproved spending or real transactions.

| ID | R&D spike | Evidence / output | Fallback or gate |
|---|---|---|---|
| R01 | India/region competitor scan: Qoruz, Kofluence, Collabstr and other direct hiring/credit tools | Current public pricing, feature/policy comparison, user pain; cite actual pages | Reframe USP, no false exclusivity |
| R02 | 20 creator + 20 brand interviews and 5–10 pilot projects | Consent, anonymized notes, willingness to pay, actual conversion and response | Narrow niche, manual concierge |
| R03 | Credit pricing + free Link experiment | Paid conversion, repeat spend, decline/expiry ratio, link vs discovery, unit margin | Adjust pack/quotas with founder approval |
| R04 | Meta Instagram API | Current login type, eligibility, review, scopes, allowed fields, quotas, token refresh/disconnect, deletion; test with consenting professional account | Manual evidence with source label |
| R05 | YouTube Data/Analytics APIs | OAuth scope, quota, owned channel metrics, terms, stale/disconnect and deletion | Manual channel proof |
| R06 | Other social networks | Each official API cost/permission/terms and real user need | Defer |
| R07 | Razorpay platform-fee checkout | Merchant category and approval, test order, capture, signature, replay, out-of-order event, refund, reconciliation and actual fees | Sandbox only until approval |
| R08 | Future payment protection | Provider suitability, legal/tax responsibilities, seller KYC, refund/chargebacks, settlement, no misleading escrow claim | Direct external payment at MVP |
| R09 | Postgres vs existing Mongo | Repository audit, transaction benchmark, uniqueness/locking, schema migration options | Retain existing until ADR |
| R10 | Search and ranking | 10K synthetic profiles, filter latency, relevance labels, cold-start fairness, UGC weight | Postgres indexed search, deterministic fallback |
| R11 | Identity/fraud verification | Low-data proof, manual review time, false positives, appeals, security and vendor pricing | Manual checks, no fake-follower guarantee |
| R12 | DPDP, ASCI, consumer and contractual policies | Primary notified legal text, effective dates, data flow and legal sign-off | No live paid launch until applicable obligations addressed |
| R13 | GST and accounting | CA advice on service credits, expiry, refunds, invoicing, recognized revenue, marketplace implications | No unsupported tax automation |
| R14 | Hosting/cost | Current provider quotes, CPU/RAM/storage/egress, mail and monitoring, backup/restore, realistic monthly load | Lean VPS + object storage, scale after metrics |
| R15 | Notification and anti-spam | SES/Resend pricing/verification, consent, rate limit; WhatsApp only after template/opt-in review | In-app + email |
| R16 | Accessibility and creator mobile UX | Real device tests, contrast, keyboard, loading/slow network, usability feedback | Improve base UX first |
| R17 | Privacy & security threat model | Data inventory, object permissions, threat cases, test and retention | Block high-risk release |
| R18 | Domain/trademark | Official registry classes, domain check, legal counsel | Do not claim availability |
| R19 | Claude skills evaluation | Representative task prompts, expected outputs, regression of skill instructions, context cost | Revise metadata and skill body |
| R20 | AI tools (later) | Demand, data handling, cost/quotas, safety, hallucination controls | No AI dependency in MVP |

## Official documentation entry points checked for planning
- Claude Code skills: https://code.claude.com/docs/en/skills
- Claude Code agents: https://code.claude.com/docs/en/sub-agents
- Next.js supported releases: https://nextjs.org/support-policy
- Meta official collection: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api
- YouTube Data API: https://developers.google.com/youtube/data/getting-started
- Razorpay webhook validation: https://razorpay.com/docs/webhooks/validate-test

Check these live during each spike. Legal, provider costs, market demand, actual approvals and infrastructure performance have not been independently validated by this package.

## Spike status (2026-12-10)
| ID | Status | Note |
|---|---|---|
| R04 | DOC_VERIFIED | docs/research/RND-R04-instagram-api.md — professional accounts only; App Review + Business Verification needed |
| R05 | DOC_VERIFIED | docs/research/RND-R05-youtube-api.md — 10k units/day; 30-day data refresh/delete rule |
| R07 | DOC_VERIFIED | docs/research/RND-R07-razorpay.md — found payment bug G1 (fixed) and G2–G6 (backlog B02–B06) |
| R12 | DOC_VERIFIED | docs/research/RND-R12-dpdp.md — not legal advice; counsel sign-off required |
| R14 | DOC_VERIFIED | docs/research/RND-R14-platform-versions.md — Next 14 unsupported; Node 24/26 |
Nothing is SANDBOX_VALIDATED or PROD_APPROVED. No accounts were created and no live calls made.
