"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_BOOST_WEIGHTS = exports.DEFAULT_TIER_WEIGHTS = void 0;
exports.calculateTier = calculateTier;
/**
 * Tier boundaries — CLAUDE.md Section 6.1, cross-checked against PRD Section 6.1.
 *
 * The PRD describes nano as "1K – 10K". A profile with fewer than 1,000 followers
 * is still classified nano rather than rejected: the floor is a marketing
 * description of the band, not a listing requirement, and an OAuth sync can
 * legitimately return a count below it. There is no tier below nano to fall to.
 */
function calculateTier(followerCount) {
    if (!Number.isFinite(followerCount) || followerCount < 0) {
        throw new RangeError(`calculateTier: followerCount must be a non-negative finite number, got ${followerCount}`);
    }
    if (followerCount < 10_000)
        return 'nano';
    if (followerCount < 100_000)
        return 'micro';
    if (followerCount < 500_000)
        return 'mid';
    if (followerCount < 1_000_000)
        return 'macro';
    return 'mega';
}
/**
 * Seed values for the BoostConfig singleton — PRD Section 6.1.
 * These are defaults written once at bootstrap. The ranking service must always
 * read the live BoostConfig document, never import these (CLAUDE.md Section 6.2).
 */
exports.DEFAULT_TIER_WEIGHTS = {
    nano: 1.6,
    micro: 1.4,
    mid: 1.0,
    macro: 0.85,
    mega: 0.7,
};
exports.DEFAULT_BOOST_WEIGHTS = {
    engagementWeight: 0.5,
    responseWeight: 0.3,
    dealRateWeight: 0.2,
};
//# sourceMappingURL=tier.js.map