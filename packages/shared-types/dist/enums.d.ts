import { z } from 'zod';
/**
 * Category taxonomy — PRD Section 6.2. This is a closed set: a creator picks up
 * to 3 of these and nothing else. Categories are a filter, not a hierarchy.
 *
 * The slug is what goes in MongoDB and in query strings; the label is the only
 * thing a human ever sees. Never store the label — renaming a label must not
 * require a data migration.
 */
export declare const CATEGORIES: readonly [{
    readonly slug: "food-restaurants";
    readonly label: "Food & restaurants";
}, {
    readonly slug: "fashion-beauty";
    readonly label: "Fashion & beauty";
}, {
    readonly slug: "travel";
    readonly label: "Travel";
}, {
    readonly slug: "fitness-health";
    readonly label: "Fitness & health";
}, {
    readonly slug: "tech-gadgets";
    readonly label: "Tech & gadgets";
}, {
    readonly slug: "finance";
    readonly label: "Finance";
}, {
    readonly slug: "comedy-entertainment";
    readonly label: "Comedy & entertainment";
}, {
    readonly slug: "gaming";
    readonly label: "Gaming";
}, {
    readonly slug: "parenting-family";
    readonly label: "Parenting & family";
}, {
    readonly slug: "education";
    readonly label: "Education";
}, {
    readonly slug: "regional-vernacular";
    readonly label: "Regional / vernacular";
}, {
    readonly slug: "b2b-professional";
    readonly label: "B2B / professional";
}];
export declare const CATEGORY_SLUGS: [string, ...string[]];
export declare const categorySchema: z.ZodEnum<[string, ...string[]]>;
export type Category = (typeof CATEGORIES)[number]['slug'];
export declare const MAX_CATEGORIES_PER_CREATOR = 3;
export declare const categoryLabel: (slug: string) => string;
/** Follower tiers — PRD Section 6.1. Derived from OAuth data, never client-set. */
export declare const TIERS: readonly ["nano", "micro", "mid", "macro", "mega"];
export declare const tierSchema: z.ZodEnum<["nano", "micro", "mid", "macro", "mega"]>;
export type Tier = (typeof TIERS)[number];
/** Tiers allowed to switch auto-share on — CLAUDE.md Section 2. */
export declare const AUTO_SHARE_ELIGIBLE_TIERS: readonly Tier[];
export declare const ROLES: readonly ["brand", "creator", "admin"];
export declare const roleSchema: z.ZodEnum<["brand", "creator", "admin"]>;
export type Role = (typeof ROLES)[number];
/**
 * Proposal lifecycle. 'sent' is V2's PENDING and 'accepted' is V2's CONNECTED.
 * 'countered' (ADR-0006): the creator answered with terms; the credit stays
 * locked and chat stays closed until the brand accepts the counter.
 * 'expired', 'withdrawn' and 'cancelled' exist only under
 * FEATURE_PROTECTED_CREDITS (ADR-0002); all three release the reserved credit.
 */
export declare const PROPOSAL_STATUSES: readonly ["sent", "countered", "accepted", "declined", "expired", "withdrawn", "cancelled"];
/** Open requests: the credit is still locked and the pair cannot be re-requested. */
export declare const OPEN_PROPOSAL_STATUSES: readonly ["sent", "countered"];
/** Statuses from which no further transition is allowed. */
export declare const TERMINAL_PROPOSAL_STATUSES: readonly string[];
/**
 * How a proposal was paid for. 'spend' = V1 charge-on-send; 'reserve' = V2
 * protected credit; 'free' = repeat request to a creator this brand is already
 * connected with (V2 Section 2.2).
 */
export declare const PROPOSAL_CHARGE_PATHS: readonly ["spend", "reserve", "free"];
export type ProposalChargePath = (typeof PROPOSAL_CHARGE_PATHS)[number];
/** Append-only wallet movements. reserve/consume/release are V2 (ADR-0002). */
export declare const CREDIT_TRANSACTION_TYPES: readonly ["purchase", "grant", "spend", "refund", "reserve", "consume", "release"];
export type CreditTransactionType = (typeof CREDIT_TRANSACTION_TYPES)[number];
export declare const COMPENSATION_TYPES: readonly ["cash", "barter", "hybrid"];
export type CompensationType = (typeof COMPENSATION_TYPES)[number];
export declare const proposalStatusSchema: z.ZodEnum<["sent", "countered", "accepted", "declined", "expired", "withdrawn", "cancelled"]>;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];
export declare const CONTACT_REQUEST_STATUSES: readonly ["open", "withdrawn", "declined"];
export declare const contactRequestStatusSchema: z.ZodEnum<["open", "withdrawn", "declined"]>;
export type ContactRequestStatus = (typeof CONTACT_REQUEST_STATUSES)[number];
/**
 * The gated field set — CLAUDE.md Section 2. These are the ONLY values a
 * ContactReveal may ever grant, and the only fields excluded from every default
 * projection. Adding a field here means auditing every creator-facing query.
 */
export declare const SHAREABLE_CONTACT_FIELDS: readonly ["phone", "email", "handle"];
export declare const shareableContactFieldSchema: z.ZodEnum<["phone", "email", "handle"]>;
export type ShareableContactField = (typeof SHAREABLE_CONTACT_FIELDS)[number];
export declare const CONTACT_REVEAL_METHODS: readonly ["auto", "manual", "creator-initiated"];
export declare const contactRevealMethodSchema: z.ZodEnum<["auto", "manual", "creator-initiated"]>;
export type ContactRevealMethod = (typeof CONTACT_REVEAL_METHODS)[number];
export declare const SUBSCRIPTION_PLANS: readonly ["starter", "growth", "scale"];
export declare const subscriptionPlanSchema: z.ZodEnum<["starter", "growth", "scale"]>;
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];
/**
 * Platforms a creator can connect. Follower counts come from these via OAuth
 * and drive the derived tier (Rule 12) — there is no manual entry path.
 */
export declare const SOCIAL_PLATFORMS: readonly ["instagram", "youtube"];
export declare const socialPlatformSchema: z.ZodEnum<["instagram", "youtube"]>;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
export declare const SOCIAL_PLATFORM_LABELS: Record<SocialPlatform, string>;
export declare const CREATOR_SORTS: readonly ["relevance", "followers", "engagement", "newest"];
export declare const creatorSortSchema: z.ZodEnum<["relevance", "followers", "engagement", "newest"]>;
export type CreatorSort = (typeof CREATOR_SORTS)[number];
export declare const THREAD_TYPES: readonly ["proposal", "contact-request"];
export declare const threadTypeSchema: z.ZodEnum<["proposal", "contact-request"]>;
export type ThreadType = (typeof THREAD_TYPES)[number];
//# sourceMappingURL=enums.d.ts.map