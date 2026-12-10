# RND-R12 — DPDP Act 2023 and DPDP Rules 2025: obligations relevant to Creefi

> **NOT LEGAL ADVICE.** This is an engineering reading of primary texts, written to scope backlog work.
> **Legal sign-off (Indian privacy counsel) is required** before any of it is treated as Creefi's compliance position.

- **Date:** 2026-12-10
- **Status:** DOC_VERIFIED (Rules and Act text read in full; commencement of the Act's sections and the 2026 developments come from secondary sources only, see "Unverified")
- **Question:** When do the obligations apply, and what must Creefi build: notice, consent, purpose limitation, erasure, breach notification, grievance handling, children's data, SDF status?

## Sources (all accessed 2026-12-10)
1. **DPDP Rules, 2025, G.S.R. 846(E), Gazette of India Extraordinary, dated 13 Nov 2025.**
   - Official MeitY copy: https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf. The fetch returned HTTP 403, so the text was read from a copy of the gazette printing: https://dpdpa.com/DPDP_Rules_2025_English_only.pdf. It carries the G.S.R. number, the F. No. AA-11038/1/2025-CLandES and the Government of India Press imprint.
2. **DPDP Act, 2023 (No. 22 of 2023), Gazette text dated 11 Aug 2023.** Read from the copy hosted by TRAI: https://www.trai.gov.in/sites/default/files/2024-09/DPDT_11082024.pdf. India Code (https://www.indiacode.nic.in/bitstream/123456789/22037/2/a2023-22.pdf) returned 403.
3. PIB backgrounder "DPDP Rules, 2025 Notified", 17 Nov 2025: https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf. It says the Rules were notified on **14 Nov 2025**, a day after the gazette date. It also gives the penalty figures and the 18-month phasing.
4. *Secondary:* the Act commencement breakdown, https://www.teamleaseregtech.com/updates/article/49364/meity-issued-a-notification-regarding-the-commencement-of-the-dpdp-act/
5. *Secondary:* the Removal of Difficulties Order 2026, https://www.scconline.com/blog/post/2026/10/15/dpdp-removal-of-difficulties-order-2026/
6. *Secondary:* the proposal to shorten the timeline, https://www.mondaq.com/india/data-protection/1773554/meity-plans-to-cut-short-dpdp-compliance-timeline-and-notify-cross-border-restrictions-for-sdfs

## Commencement (Rules r.1, verified from [1])
- **Rules 1, 2 and 17–21 (the Board)** took effect on publication, **13 Nov 2025**.
- **Rule 4 (Consent Managers)** takes effect one year after publication, about **13 Nov 2026**, so it is now in force.
- **Rules 3 and 5–16 and 22–23** take effect 18 months after publication, about **13 May 2027**. These are notice, security, breach, erasure, children, SDF, rights and cross-border. Some sources say 14 May 2027 because of the one-day difference in publication date. Plan for the earlier date.
- The Act's own sections were brought into force in matching phases by a separate S.O. According to [4] (secondary), ss. 3–17 and 28–34 start at 18 months, s.6(9) and s.27(1)(d) at 1 year, and ss. 1(2), 2 and 18–26 immediately. **Not checked against the Gazette.**

## Obligations that apply to Creefi (verified text)
| Topic | Provision | What it requires |
|---|---|---|
| Notice | Act s.5(1); Rules r.3 | A standalone notice in plain language with an **itemised description of the personal data** and the **specified purpose(s)**, plus links or means to withdraw consent (as easily as it was given), to exercise rights, and to complain to the Board. |
| Consent | s.6(1), (3), (4), (6), (10) | Consent must be "free, specific, informed, unconditional and unambiguous with a clear affirmative action", **limited to data necessary** for the purpose. The request must be available in English or an Eighth Schedule language. Withdrawal must be as easy as giving consent. After withdrawal, the fiduciary must cease processing and make its processors cease. **The Data Fiduciary must prove that notice and consent were given.** |
| Purpose limitation / erasure | s.8(7), 8(8), 12(3); r.8 | Erase the data on withdrawal of consent, or once it is reasonable to assume the purpose is no longer served, whichever comes first, and make processors erase it too. Erase on the Data Principal's request, unless retention is needed for the purpose or required by law. |
| Fixed inactivity erasure | r.8(1)–(2), Third Schedule | Erasure after 3 years of inactivity, with a **48-hour advance notice**. This applies only to e-commerce entities with ≥2 crore users, online gaming intermediaries with ≥50 lakh users, and social media intermediaries with ≥2 crore users. **Creefi is unlikely to be in these classes at launch** (assumption). |
| Minimum log retention | r.8(3); r.6(1)(e) | Keep the personal data, traffic data and processing logs for **at least 1 year** from processing, for the Seventh Schedule purposes (state requests), **even if the account is deleted** (Illustration, Case 1). After that, erase unless another law requires retention. |
| Security | s.8(5); r.6 | Encryption, obfuscation, masking or tokenisation; access control; access logs with monitoring; backups; logs kept 1 year; security clauses in processor contracts. |
| Breach | s.8(6); r.7 | **Data Principals: "without delay"**, through their user account or registered channel. The message covers the nature, extent and timing of the breach, likely consequences, mitigation, steps they can take, and a contact. **Board: "without delay"** with an initial description, then **within 72 hours** of becoming aware a detailed report: facts, cause, mitigation, any findings on who caused it, remediation, and a report on the notices sent to Data Principals. |
| Contact | s.8(9); r.9 | Publish the business contact of a DPO, or of a person who can answer processing questions, on the site or app and in every rights response. |
| Grievance / rights | s.8(10), s.13; r.14 | Run a grievance mechanism and **publish a response period of at most 90 days**. Publish how to exercise rights and which identifier is needed. Support nomination (s.14). A Data Principal must use the fiduciary's process before going to the Board. |
| Children | s.2(f), s.9; r.10 | A child is anyone **under 18**. **Verifiable parental consent** is needed before processing. The parent's adulthood is checked against identity and age details already held, or against an authorised entity or DigiLocker token. **No tracking, behavioural monitoring or targeted advertising directed at children.** Exemptions (Fourth Schedule) cover narrow classes such as education and health, not marketplaces (assumption). |
| SDF | s.10; r.13 | Only fiduciaries the Central Government **notifies** are SDFs. The criteria are the volume and sensitivity of data, risk to rights, sovereignty, electoral democracy, security and public order. **Creefi is unlikely to be notified** (assumption). If notified: a DPO in India, an independent audit, a DPIA every 12 months, algorithmic due diligence and possible localisation. |
| Consent Managers | s.6(7)–(9); r.4 | Optional for us. Users may route consent through a Board-registered Consent Manager, which must be an Indian company. |
| Cross-border | r.15 | Transfers abroad are allowed, subject to any Central Government orders. |
| Penalties | Act Schedule; [3] | Up to ₹250 crore for failing to keep security safeguards. Up to ₹200 crore each for failing to notify a breach and for breaching children's obligations. Up to ₹50 crore for other breaches. |

## Unverified or moving items (re-check on the Gazette before relying)
- **Act section commencement list.** Secondary only [4]; sources disagree (one says ss. 3–17 started immediately).
- **Proposal to shorten the timeline.** Jan–Apr 2026 commentary [6] reports MeitY consulting on cutting 18 months to 12 (and making r.15 and r.23 immediate). **No notified amendment was found.** If one is notified, the 13 May 2027 date could move to an earlier date.
- **Removal of Difficulties Order, 2026.** Reported as notified on 5 Oct 2026 and effective 6 Oct 2026 [5]. It makes wording fixes to s.9(1) and s.10(2)(c)(ii) and changes no dates. The Gazette S.O. number was not seen.
- **Retention under other laws** (GST invoices, income tax, KYC for payouts) overrides erasure under s.8(7). Periods to be confirmed by a CA or counsel (not researched).

## Gap vs current code (read only, nothing edited)
- `models/ConsentRecord.ts` already exists: immutable rows recording purpose `matchmaking`, `policyVersion`, IP and UA, written at signup in `routes/auth.routes.ts`. This supports the s.6(10) burden of proof.
- No endpoint for **consent withdrawal** or **account erasure** was found, and no erasure job (CLAUDE.md §11 and Sprint 8).
- No **age gate / 18+ declaration** and no parental-consent flow (grep for DOB, age or minor found nothing).
- No **breach-notification workflow** stub (r.7 lists the required report fields; CLAUDE.md §11 asks for this stub).
- No published **grievance or contact** surface or response period (r.9, r.14).

## Risks
- **Teen creators are common** in nano influencer marketing. If they are allowed to sign up, Creefi needs a r.10 parental-consent flow and must keep **boost ranking or any behavioural features away from children** (s.9(3)).
- **Erasure vs the 1-year log rule vs tax retention** pull in different directions. Purging gated fields on account deletion (CLAUDE.md §11) has to coexist with a restricted, time-boxed archive of processing logs. Counsel must define the design.
- The 72-hour Board report needs on-call ownership and access logs (r.6). These cannot be added after a breach.

## Recommendation (for counsel to confirm)
1. **MVP: creators and brand users must be 18+.** Use a self-declaration at signup, stored in `ConsentRecord`. Revisit a r.10 parental-consent flow only if the product wants teen creators.
2. Before 13 May 2027:
   - Itemised, purpose-specific notice (r.3) with English plus Hindi/Bengali options.
   - One-click consent withdrawal.
   - Erasure on request or withdrawal, with a legal-hold exception list.
   - Published grievance contact and ≤90-day SLA.
   - Breach runbook with a 72-hour Board report template.
   - Access logs kept ≥1 year.
3. Treat Creefi as a normal Data Fiduciary (not an SDF) and record that assumption in the DPIA-lite.

## Impact on code/backlog
New Sprint 8 items:
- `POST /api/consent/withdraw`
- `DELETE /api/account` plus an erasure job that purges gated fields and keeps legal-hold records
- Age declaration at signup
- `BreachIncident` model and runbook (r.7 fields)
- Grievance and DPO page
- Access-log retention ≥1 year (r.6)
- Processor contracts (Atlas, Razorpay, email/SMS) reviewed for r.6(1)(f)
