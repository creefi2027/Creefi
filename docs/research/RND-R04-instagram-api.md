# RND-R04 — Instagram API: creator follower count via OAuth

- **Date:** 2026-12-10
- **Status:** DOC_VERIFIED (docs only; no sandbox call, no App Review submitted, no account approval)
- **Spike row:** docs/RESEARCH.md R04 (fallback: manual evidence with a source label)

## Question
Which current official Instagram API lets a creator authorize Creefi via OAuth to read their own
follower count and basic media/engagement metrics? Covers eligibility, scopes, App Review, tokens,
refresh, rate limits, deletion callbacks, and whether personal accounts work.

## Sources (all accessed 2026-12-10)
1. Instagram API with Instagram Login (overview): https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login
2. Business Login for Instagram: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login
3. Get started (/me fields): https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/get-started
4. Create a Meta app with Instagram: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/create-a-meta-app-with-instagram
5. Instagram Platform overview: https://developers.facebook.com/docs/instagram-platform/overview
6. App Review for Instagram Platform: https://developers.facebook.com/docs/instagram-platform/app-review
7. IG User reference: https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user
8. /me reference: https://developers.facebook.com/docs/instagram-platform/reference/me
9. Insights: https://developers.facebook.com/docs/instagram-platform/insights
10. Changelog: https://developers.facebook.com/docs/instagram-platform/changelog
11. Basic Display shutdown blog (2024-09-04): https://developers.facebook.com/blog/post/2024/09/04/update-on-instagram-basic-display-api
12. Rate limiting: https://developers.facebook.com/docs/graph-api/overview/rate-limiting
13. Data deletion callback: https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback
14. Business Discovery: https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/business_discovery

## Verified capabilities
- **Basic Display API is dead.** Meta announced it on 2024-09-04 and shut it down on **2024-12-04**.
  After that date "All requests to the Instagram Basic Display API will return an error message" [10].
  Meta also said "there will no longer be a set of Instagram APIs for consumer developer apps" [11].
- **Recommended path: Instagram API with Instagram Login** (Business Login for Instagram), launched
  2024-07-23. It needs no Facebook Page and uses the `graph.instagram.com` host [10][1][5]. The
  alternative, Instagram API with Facebook Login, needs a Page-linked account, uses
  `graph.facebook.com`, and needs `instagram_basic` + `pages_read_engagement` [7].
- **Own follower count:** `GET https://graph.instagram.com/v27.0/me?fields=user_id,username,account_type,followers_count,follows_count,media_count`
  [3][8]. `account_type` is `Business` or `Media_Creator` [3]. The required permission is
  `instagram_business_basic` [7].
- **Engagement:** this needs a separate `instagram_business_manage_insights` permission [9]. "Some
  metrics are not available on Instagram accounts with fewer than 100 followers." User metrics are
  kept for up to 90 days, and unavailable data comes back as an empty set, not 0 [9]. Deprecations:
  `video_views` (all versions from 2025-01-08); `impressions`, `plays` and others (all versions from
  2025-04-21, replaced by `views`) [10]. Basic per-media `like_count`/`comments_count` fields on
  media need only `instagram_business_basic`. That is an *assumption*: we did not open the media
  reference page.

## Constraints
- **Eligibility:** "your app users must have an Instagram professional account" (Business or Creator)
  [5]. Personal accounts have **no** supported API path [5][11]. Business Discovery can read another
  account's `followers_count`, but only for Business/Creator accounts, and only with a Facebook Login
  token plus Page permissions [14]. It does not help with personal accounts. **Personal account →
  manual proof fallback** (as R04 expects).
- **Scopes (current names):** `instagram_business_basic` and optionally
  `instagram_business_manage_insights`. The old `business_basic` etc. were deprecated on 2025-01-27
  [2][10].
- **Authorize URL:** `https://www.instagram.com/oauth/authorize?client_id&redirect_uri&response_type=code&scope&state`.
  Optional `enable_fb_login` and `force_reauth` [2]. The code is valid for 1 h and works once. The
  trailing `#_` must be stripped. A denial redirects back with `error=access_denied&error_reason=user_denied` [2].
- **Tokens [2][5]:**
  - Short-lived Instagram User token: `POST https://api.instagram.com/oauth/access_token`, valid for
    **1 hour**. The documented response is **nested**:
    `{"data":[{"access_token","user_id","permissions"}]}` [2].
  - Long-lived token: `GET https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=…`,
    valid for **60 days**. Server-side only, because it carries the app secret.
  - Refresh: `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token`.
    Only works if the token is ≥24 h old and not expired. "Tokens that have not been refreshed in
    60 days will expire and can no longer be refreshed."
- **App Review / access levels:** Standard Access is the default. It only covers accounts you own or
  manage. Serving creators you don't own needs **Advanced Access**, which "requires App Review and
  Business Verification" [5][6]. You need ≥1 successful API call before you can request Advanced
  Access for `instagram_business_basic`. You also need screencasts per permission [4][6]. The app
  must be a **Business-type** Meta app [4]. Test accounts must be public and added under App Roles [4].
- **Rate limits:** Business Use Case limit of `4800 × impressions` (the account's impressions in the
  last 24 h) calls per 24 h, per app–user pair. Usage shows in the `X-Business-Use-Case-Usage`
  header, and the limit error is code 80002 [5][12]. A low-reach nano creator therefore has a small
  budget, but one `/me` call per sync is negligible.
- **Deletion/deauthorize:** Business login settings require both a **Deauthorize callback URL** and
  a **Data deletion request URL** [4]. The deletion callback receives a `signed_request`
  (HMAC-SHA256 with the app secret). It must start deletion and return
  `{url, confirmation_code}` [13].

## Gap vs current code (apps/api/src/services/socialProviders/instagram.ts)
1. **Token response shape.** The code reads `token.access_token` at the top level. The docs show
   `data[0].access_token` [2]. As written, this would throw "no access token returned" if the
   documented shape is what comes back. Confirm in the sandbox and accept both shapes.
2. **No `#_` stripping** of the code before exchange [2]. The route or client may do this. We did not verify that.
3. **Unversioned Graph URL** (`graph.instagram.com/me`). The docs use `/v27.0/me`. Pin a version and
   track deprecations.
4. **No long-lived exchange, token storage, or `refreshSnapshot`.** The 1 h token is thrown away, so
   the scheduled re-sync (CLAUDE.md Rule 12 / 6.1) cannot run for Instagram. Fix: exchange for 60-day
   token → store encrypted → refresh before 60 d → mark stale and ask to reconnect on failure.
5. **No `account_type` check.** A personal account fails with a generic error. Read `account_type`
   and return a typed "professional account required → manual proof" error.
6. **No deauthorize or data-deletion callback routes** exist in `apps/api/src`. Both are mandatory
   fields in app setup [4] and are DPDP-relevant (CLAUDE.md §11).
7. **The authorize step (scope string, `state`) is not in the adapter.** Ensure it requests
   `instagram_business_basic` (new name), not `business_basic` or Basic Display `user_profile`.
8. `engagementRate` is never set. Computing it needs media fields and/or `instagram_business_manage_insights`
   (extra review), and metrics are empty for <100 followers.
9. `INSTAGRAM_CLIENT_ID` must be the **Instagram App ID** from the API setup page, not the Meta App
   ID [2]. Env docs should say so (assumption that they differ in our app; check the dashboard).

## Risks
- **App Review + Business Verification of GrindX** is a gating dependency for any non-test creator.
  The timeline is not documented. Treat Instagram OAuth as unavailable in prod until approved.
- Many Indian nano creators keep **personal** accounts, so a large share of Instagram connects will
  need the manual-proof path.
- Meta deprecates metrics and fields often (see changelog). Pin a version and re-check this note
  quarterly.

## Recommendation
- Build on **Instagram API with Instagram Login**, requesting only `instagram_business_basic` for
  MVP (followers and media count). Defer `instagram_business_manage_insights` until engagement is
  needed, so App Review stays small.
- Fix gaps 1–6 before staging. Ship a manual-proof fallback (screenshot + admin verify, labelled
  "self-reported, admin-verified") for personal accounts and while review is pending.
- Next status step: SANDBOX_VALIDATED with a consenting test professional account (no spend, no
  third-party contact).

## Impact on code/backlog
- instagram.ts: response parsing, version pin, long-lived exchange, `refreshSnapshot`, account_type check.
- New: encrypted token storage on the social account, a scheduled refresh job, and
  deauthorize/data-deletion webhook routes (signed_request verification, Zod-validated).
- Env: document the Instagram App ID. Optional API version constant.
