# RND-R14 — Platform versions: Next.js, Node.js, MongoDB server, Mongoose

- **Date:** 2026-12-10
- **Status:** DOC_VERIFIED (vendor support pages only; no upgrade was attempted)
- **Question:** Are the repo's runtime and framework versions still supported as of Dec 2026, and what should we upgrade to?

## Sources (all accessed 2026-12-10)
1. Next.js support policy: https://nextjs.org/support-policy
2. Next.js 16 upgrade guide (lastUpdated 2026-12-04): https://nextjs.org/docs/app/guides/upgrading/version-16
3. Node.js release schedule (official data file): https://raw.githubusercontent.com/nodejs/Release/main/schedule.json
4. MongoDB lifecycle schedules: https://www.mongodb.com/legal/support-policy/lifecycles
5. Mongoose version support: https://mongoosejs.com/docs/version-support.html
6. Mongoose/MongoDB compatibility: https://mongoosejs.com/docs/compatibility.html

## Current repo state (read from the repo)
- `apps/web/package.json`: `next ^14.2.24` (**14.2.35 installed**), `react ^18.3.1`. `apps/web/middleware.ts` exists. `eslint.config.mjs` (flat config) exists.
- `apps/api/package.json`: `mongoose ^8.9.5` (**8.24.2 installed**).
- Local Node is 22.19 (per the brief). No `engines` field or `.nvmrc` was found. mongod is 7.0.x (per the brief).

## Verified facts
**Next.js** [1]
- Active LTS: **16.x** (released 2025-10-21). Maintenance LTS: **15.x** (released 2024-10-21).
- **14.x is listed under "Unsupported Versions".** So are 13.x and older.
- A major stays in Maintenance LTS for 2 years from its release. Next.js 15 is extended: "We'll continue publishing security releases for Next.js 15 through Jan. 31, 2027."
- "In rare cases" Vercel patches versions outside the policy. That is discretionary and cannot be relied on.
- No Next.js 17 is listed. The page gives no end date for 16.x.

**Next.js 16 requirements and breaking changes that matter here** [2]
- Node **≥ 20.9.0**, TypeScript ≥ 5.1. Browsers: Chrome/Edge/Firefox 111+, Safari 16.4+.
- The App Router uses React **19.2** (canary channel).
- Synchronous `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are removed; use `npx @next/codemod@canary next-async-request-api .`.
- `middleware.ts` is deprecated and renamed to `proxy.ts`. Proxy runs on the Node.js runtime only; edge middleware must stay `middleware`. **This affects `apps/web/middleware.ts`.**
- Turbopack is the default for dev and build. A custom `webpack` config fails `next build` unless `--webpack` is passed.
- `next lint` is removed (the repo already has a flat ESLint config). `next/image` defaults changed: `qualities: [75]`, `minimumCacheTTL` is 4 h, local-IP optimization is blocked, and at most 3 redirects are followed.
- Parallel-route slots need a `default.js`. `serverRuntimeConfig` and `publicRuntimeConfig` are removed. AMP is removed.
- Codemod: `npx @next/codemod@canary upgrade latest`.

**Node.js** [3]

| Line | Active LTS from | Maintenance from | End of life | Status on 2026-12-10 |
|---|---|---|---|---|
| 20 (Iron) | 2023-10-24 | 2024-10-22 | **2026-04-30** | **EOL** |
| 22 (Jod) | 2024-10-29 | 2025-10-21 | 2027-04-30 | Maintenance LTS (about 4.5 months left) |
| 24 (Krypton) | 2025-10-28 | 2026-10-20 | 2028-04-30 | Maintenance LTS |
| 26 (Lithium) | 2026-10-28 | 2027-10-20 | 2029-04-30 | **Active LTS** |

**MongoDB server** [4] (the Enterprise Advanced server table; the page has no separate Community table)

| Release | Released | End of life |
|---|---|---|
| 7.0 | Aug 2023 | **2027-08-31** |
| 8.0 | Oct 2024 | **2029-10-31** |
| 8.2 | Sep 2025 | 2026-07-31 (already EOL) |
| 8.3 | May 2026 | 2029-10-31 |
| 9.0 | Sep 2026 | 2031-10-31 |

The 8.1 entry is Atlas-only and reached EOL on 2025-09-30.

**Mongoose** [5][6]
- 9.x is current (released 2025-11-21; latest 9.13.3).
- 8.x is "prior" and still "receives selected features, improvements, and bug fixes" (latest 8.24.13). **No EOL date has been announced.** 7.x reaches EOL on 2027-11-01 and 6.x on 2027-02-01.
- Compatibility: MongoDB 7.x needs Mongoose ^7.4 / ^8 / ^9. MongoDB 8.x needs Mongoose **^8.7** / ^9. The page has no row for MongoDB 9.x.

## Risks
- **Next 14 gets no security fixes.** The web app faces the public internet and handles auth cookies. This is the most urgent item.
- Next 15 is only a short stop: its security releases end 2027-01-31, about 7 weeks from today.
- Node 22 reaches EOL on 2027-04-30. Without an `engines` field or `.nvmrc`, CI and production may already be running a different Node from local.
- MongoDB 7.0 has about 9 months of support left. Mongoose 8 has no fixed EOL, but new work goes to 9.x.
- Moving to React 19 can break third-party UI packages (shadcn/Radix peers). This is an **assumption**; run `npm ls` after bumping to check.

## Recommendation
1. **Web: upgrade to Next.js 16 (Active LTS) with React 19.2 directly, skipping 15.** Do it on its own branch:
   - Run the `upgrade` codemod, then the async-request-API codemod.
   - Rename `middleware.ts` → `proxy.ts`, unless it relies on the edge runtime.
   - Check the `next/image` config and remove any `next lint` script.
   - Run the full web test suite and click through all three portals.
2. **Node: standardise on Node 24 LTS now** (supported to 2028-04-30; meets Next 16's ≥20.9). Add `"engines": { "node": ">=24 <25" }` and `.nvmrc` = `24`, and use the same version in CI and production images. Node 26 (Active LTS) is fine later, after dependencies are confirmed on it.
3. **MongoDB: target 8.0 for staging and production (Atlas), and plan the 7.0 → 8.0 move before mid-2027.** Avoid short-lived minors like 8.2. 9.0 is newer, but Mongoose has not published a compatibility row for it yet.
4. **Mongoose: stay on 8.x for now** (8.24 supports MongoDB 8.x) and bump to the latest 8.24.x. Open a backlog item to move to 9.x after the Next 16 upgrade lands. Do not run both upgrades at once.

## Impact on code/backlog
- New item: "Upgrade web to Next 16 + React 19" (P0, security). It touches `apps/web/middleware.ts`, every page that reads `params` or `searchParams`, and `next.config.mjs`.
- New item: "Pin Node 24 (`engines`, `.nvmrc`, CI image)".
- New item: "Atlas cluster on MongoDB 8.0; migrate local mongod 7.0 → 8.0".
- Deferred: "Mongoose 9 migration" (read the 8→9 migration guide first; not researched here).
- CLAUDE.md Rule 1 says "Next.js 14 (App Router)". **Changing it needs owner sign-off**, so this is flagged rather than edited.
