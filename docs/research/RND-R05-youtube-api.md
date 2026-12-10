# RND-R05 — YouTube Data API v3 / Analytics: creator subscriber count via OAuth

- **Date:** 2026-12-10
- **Status:** DOC_VERIFIED (docs only; no API call made, no OAuth verification or quota audit submitted)
- **Spike row:** docs/RESEARCH.md R05 (fallback: manual channel proof)

## Question
How can Creefi read the authorizing creator's own channel statistics? Covers OAuth scope vs API
key, quota and its cost, quota extension, the storage and deletion obligations in the YouTube API
Services policies, and YouTube Analytics for private metrics.

## Sources (all accessed 2026-12-10)
1. channels resource: https://developers.google.com/youtube/v3/docs/channels
2. channels.list: https://developers.google.com/youtube/v3/docs/channels/list
3. Quota costs: https://developers.google.com/youtube/v3/determine_quota_cost
4. Revision history: https://developers.google.com/youtube/v3/revision_history
5. Quota & compliance audits: https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits
6. Developer Policies: https://developers.google.com/youtube/terms/developer-policies
7. Analytics reports.query: https://developers.google.com/youtube/analytics/reference/reports/query
8. YouTube Analytics overview: https://developers.google.com/youtube/analytics
9. Google OAuth 2.0 overview (refresh-token expiry): https://developers.google.com/identity/protocols/oauth2
10. OAuth for web server apps: https://developers.google.com/identity/protocols/oauth2/web-server
11. OAuth scopes list: https://developers.google.com/identity/protocols/oauth2/scopes
12. OAuth verification FAQ: https://support.google.com/cloud/answer/9110914

## Verified capabilities
- **Own channel:** `GET /youtube/v3/channels?part=snippet,statistics&mine=true`.
  "Requests that use `mine` … require OAuth 2.0 authorization" [2]. Accepted scopes include
  `youtube.readonly`, `youtube`, `youtube.force-ssl` and `youtubepartner` [2].
  **`youtube.readonly` is the least-privilege choice.**
- **Public lookup:** `id`, `forHandle` (with or without `@`) or `forUsername` "doesn't require
  authorization" [2]. An API key is the normal credential here. The page does not say "API key"
  explicitly, so that part is an assumption. Exactly one filter is allowed per request, and more
  than one returns 400 [2].
- **Fields [1]:** `statistics.subscriberCount` (string), `hiddenSubscriberCount` (boolean),
  `viewCount` (string), `videoCount` (string, public videos only), and `snippet.customUrl`
  ("`@handle` or legacy custom URL").
- **Rounding (2019-09-10) [4]:** subscriberCount is "rounded down to three significant figures for
  subscriber counts greater than 1000". For example, 123,456 → `123000`. This applies "even in cases
  where a user sends an authorized request for data about their own channel". Exact counts exist
  only in YouTube Studio.
- **Hidden counts:** the docs only say the flag shows whether the count is hidden from public view
  [1][4]. *Unverified:* whether `subscriberCount` is omitted or still returned to the owner when
  hidden. Check in the sandbox.
- **viewCount semantics changed:** Shorts views count starts and replays from 2025-03-31. Counting
  starts at playback from 2026-08-27. Co-views are included from 2026-11-16 [4]. Do not treat
  view-based ratios as stable over time.
- **YouTube Analytics API (private metrics):** `reports.query` with `ids=channel==MINE`,
  `startDate`, `endDate` and `metrics` (for example `views`, `estimatedMinutesWatched`,
  `averageViewDuration`, `likes`, `subscribersGained`) [7]. The scopes are
  `yt-analytics.readonly` (+ `yt-analytics-monetary.readonly` for revenue). The page also says
  requests "now require access to the `youtube.readonly` scope". The page is inconsistent, so
  request both [7]. Only channel owners (or content owners) can get reports [8].

## Constraints
- **Quota [3][5]:** the default is **10,000 units/day** for general endpoints. `search.list` and
  `videos.insert` have their own buckets, and search.list is limited to 100 calls/day. Granular
  buckets arrived on 2026-06-01 [4]. `channels.list` = **1 unit**. Invalid requests still cost ≥1
  unit. Quota resets at midnight PT. With 1 call per creator per sync, about 10K creator-syncs/day
  fit in the default quota.
- **Quota extension [5]:** the "YouTube API Services – Audit and Quota Extension Form" requires a
  **compliance audit** first (one audit counts for 12 months). The page gives no timeline and
  offers no paid quota.
- **OAuth:** use `access_type=offline` to get a refresh token. Revoke via `POST https://oauth2.googleapis.com/revoke` [10].
  Refresh tokens die on user revoke, after 6 months unused, or in **7 days while the consent screen
  is in "Testing" with an External user type**. There is also a cap of 100 tokens per account per
  client, with the oldest invalidated silently [9]. Public apps using user-data scopes "must complete
  a verification process" [10]. The verification FAQ requires a demo video of the OAuth flow and
  quotes ~10 days for sensitive-scope verification [12]. *Unverified:* whether `youtube.readonly`
  is classed as sensitive. Check the Cloud Console consent-screen page [11].
- **Developer Policies [6]:**
  - Authorized data stored longer than 30 days must be deleted or refreshed (III.E.4.c). For
    statistics, the client must re-confirm authorization every 30 days (III.E.4.b).
  - Non-authorized (API-key) statistics must not be stored for more than 30 days (III.E.4.b/d).
  - Deletion deadlines: user deletion request → within 7 days (III.E.4.g). In-app revocation →
    within 7 days. Revocation via Google security settings → within 30 days (III.D.2.3).
  - The privacy policy must be agreed before access and must tell users they can revoke via the
    Google security settings page (III.A.2).
  - **No derived metrics:** clients "must not … access or use API Data to create new or derived data
    or metrics" (III.E.4.h). The exception from 2026-06-01 is only for audited analytics developers
    who apply for it (Section L). Data can only be aggregated across channels under the same
    content owner (III.E.2).

## Gap vs current code (apps/api/src/services/socialProviders/youtube.ts)
1. **Env mismatch.** `YOUTUBE_CLIENT_ID`/`YOUTUBE_CLIENT_SECRET` are read from `process.env` but are
   not in `config/env.ts` (only `YOUTUBE_DATA_API_KEY` is). That breaks Rule 9 fail-fast. They should
   be validated at startup.
2. **API key + Bearer together.** `key=` is unnecessary with an OAuth token for `mine=true`. It is
   harmless, but it ties quota attribution to the key's project. *Assumption:* both are in the same
   Cloud project, so no functional gap.
3. **No offline access, refresh-token storage, or `refreshSnapshot`.** The scheduled re-sync (Rule
   12) cannot run, and the policy requires refresh or deletion of stored stats within 30 days anyway.
   That makes a ≤30-day re-sync job a **compliance** requirement, not just a freshness one.
4. **hiddenSubscriberCount ignored.** If the count is hidden and `subscriberCount` is absent, the
   adapter throws a generic error. It should return a typed "hidden subscribers → manual proof" error.
5. **Rounding not surfaced.** The stored followerCount is a lower bound (3 significant figures).
   This is fine for tier thresholds (10K/100K/500K/1M are exactly representable), but the UI should
   not show the number as exact.
6. **Revocation/deletion.** Nothing calls the Google revoke endpoint on disconnect, and there is no
   7-day deletion guarantee for stored YouTube data after disconnect. Check `disconnectSocialAccount`
   against III.D.2.3 / III.E.4.g.
7. **engagementRate never computed.** Computing it from API data is likely a prohibited "derived
   metric" under III.E.4.h. Tier bucketing of subscriberCount may also count as derived data. That
   is a legal-review **assumption**, not settled.
8. The scope string and `access_type=offline` are built outside the adapter. Ensure only
   `youtube.readonly` is requested for MVP.

## Risks
- **Derived-metric policy (III.E.4.h)** may block showing a Creefi-computed engagement score built
  from YouTube data, and possibly tier labels too. Needs legal or YouTube API compliance review
  before Sprint 6 boost ranking uses YouTube inputs.
- Google OAuth app verification and a YouTube compliance audit (if we ever need more quota) are
  external gates with no SLA.
- While the consent screen is in Testing, refresh tokens expire in 7 days. This will look like
  "random disconnects" on staging.

## Recommendation
- Use OAuth with `youtube.readonly`, `access_type=offline` and `channels.list mine=true` for own
  stats. Skip the API key for creator syncs. Keep the key only for optional public lookups, and
  don't store those results for more than 30 days.
- Run a re-sync job at most every 30 days per creator. On refresh failure, mark the account stale
  and purge YouTube-sourced data within the policy windows.
- Defer the YouTube Analytics API (`yt-analytics.readonly`) until there is a cleared use case for
  private metrics. Do not build derived YouTube metrics without review.
- Manual channel proof is the fallback for hidden counts and for creators who refuse OAuth.

## Impact on code/backlog
- env.ts: add YOUTUBE_CLIENT_ID/SECRET (fail fast).
- youtube.ts: hidden-count handling, `refreshSnapshot`, refresh-token storage (encrypted).
- socialAccounts.ts: revoke on disconnect, deletion SLA, ≤30-day refresh/purge job.
- Privacy policy: add the YouTube ToS / Google Privacy Policy references and the revocation link.
