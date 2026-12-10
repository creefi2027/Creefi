import type { Tier } from './enums';
/**
 * Tier boundaries — CLAUDE.md Section 6.1, cross-checked against PRD Section 6.1.
 *
 * The PRD describes nano as "1K – 10K". A profile with fewer than 1,000 followers
 * is still classified nano rather than rejected: the floor is a marketing
 * description of the band, not a listing requirement, and an OAuth sync can
 * legitimately return a count below it. There is no tier below nano to fall to.
 */
export declare function calculateTier(followerCount: number): Tier;
/**
 * Seed values for the BoostConfig singleton — PRD Section 6.1.
 * These are defaults written once at bootstrap. The ranking service must always
 * read the live BoostConfig document, never import these (CLAUDE.md Section 6.2).
 */
export declare const DEFAULT_TIER_WEIGHTS: Record<Tier, number>;
export declare const DEFAULT_BOOST_WEIGHTS: {
    readonly engagementWeight: 0.5;
    readonly responseWeight: 0.3;
    readonly dealRateWeight: 0.2;
};
//# sourceMappingURL=tier.d.ts.map