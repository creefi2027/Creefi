"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.threadTypeSchema = exports.THREAD_TYPES = exports.creatorSortSchema = exports.CREATOR_SORTS = exports.SOCIAL_PLATFORM_LABELS = exports.socialPlatformSchema = exports.SOCIAL_PLATFORMS = exports.subscriptionPlanSchema = exports.SUBSCRIPTION_PLANS = exports.contactRevealMethodSchema = exports.CONTACT_REVEAL_METHODS = exports.shareableContactFieldSchema = exports.SHAREABLE_CONTACT_FIELDS = exports.contactRequestStatusSchema = exports.CONTACT_REQUEST_STATUSES = exports.proposalStatusSchema = exports.COMPENSATION_TYPES = exports.CREDIT_TRANSACTION_TYPES = exports.PROPOSAL_CHARGE_PATHS = exports.TERMINAL_PROPOSAL_STATUSES = exports.OPEN_PROPOSAL_STATUSES = exports.PROPOSAL_STATUSES = exports.roleSchema = exports.ROLES = exports.AUTO_SHARE_ELIGIBLE_TIERS = exports.tierSchema = exports.TIERS = exports.categoryLabel = exports.MAX_CATEGORIES_PER_CREATOR = exports.categorySchema = exports.CATEGORY_SLUGS = exports.CATEGORIES = void 0;
const zod_1 = require("zod");
/**
 * Category taxonomy — PRD Section 6.2. This is a closed set: a creator picks up
 * to 3 of these and nothing else. Categories are a filter, not a hierarchy.
 *
 * The slug is what goes in MongoDB and in query strings; the label is the only
 * thing a human ever sees. Never store the label — renaming a label must not
 * require a data migration.
 */
exports.CATEGORIES = [
    { slug: 'food-restaurants', label: 'Food & restaurants' },
    { slug: 'fashion-beauty', label: 'Fashion & beauty' },
    { slug: 'travel', label: 'Travel' },
    { slug: 'fitness-health', label: 'Fitness & health' },
    { slug: 'tech-gadgets', label: 'Tech & gadgets' },
    { slug: 'finance', label: 'Finance' },
    { slug: 'comedy-entertainment', label: 'Comedy & entertainment' },
    { slug: 'gaming', label: 'Gaming' },
    { slug: 'parenting-family', label: 'Parenting & family' },
    { slug: 'education', label: 'Education' },
    { slug: 'regional-vernacular', label: 'Regional / vernacular' },
    { slug: 'b2b-professional', label: 'B2B / professional' },
];
exports.CATEGORY_SLUGS = exports.CATEGORIES.map((c) => c.slug);
exports.categorySchema = zod_1.z.enum(exports.CATEGORY_SLUGS);
exports.MAX_CATEGORIES_PER_CREATOR = 3;
const categoryLabel = (slug) => exports.CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
exports.categoryLabel = categoryLabel;
/** Follower tiers — PRD Section 6.1. Derived from OAuth data, never client-set. */
exports.TIERS = ['nano', 'micro', 'mid', 'macro', 'mega'];
exports.tierSchema = zod_1.z.enum(exports.TIERS);
/** Tiers allowed to switch auto-share on — CLAUDE.md Section 2. */
exports.AUTO_SHARE_ELIGIBLE_TIERS = ['nano', 'micro'];
exports.ROLES = ['brand', 'creator', 'admin'];
exports.roleSchema = zod_1.z.enum(exports.ROLES);
/**
 * Proposal lifecycle. 'sent' is V2's PENDING and 'accepted' is V2's CONNECTED.
 * 'countered' (ADR-0006): the creator answered with terms; the credit stays
 * locked and chat stays closed until the brand accepts the counter.
 * 'expired', 'withdrawn' and 'cancelled' exist only under
 * FEATURE_PROTECTED_CREDITS (ADR-0002); all three release the reserved credit.
 */
exports.PROPOSAL_STATUSES = [
    'sent',
    'countered',
    'accepted',
    'declined',
    'expired',
    'withdrawn',
    'cancelled',
];
/** Open requests: the credit is still locked and the pair cannot be re-requested. */
exports.OPEN_PROPOSAL_STATUSES = ['sent', 'countered'];
/** Statuses from which no further transition is allowed. */
exports.TERMINAL_PROPOSAL_STATUSES = [
    'declined',
    'expired',
    'withdrawn',
    'cancelled',
];
/**
 * How a proposal was paid for. 'spend' = V1 charge-on-send; 'reserve' = V2
 * protected credit; 'free' = repeat request to a creator this brand is already
 * connected with (V2 Section 2.2).
 */
exports.PROPOSAL_CHARGE_PATHS = ['spend', 'reserve', 'free'];
/** Append-only wallet movements. reserve/consume/release are V2 (ADR-0002). */
exports.CREDIT_TRANSACTION_TYPES = [
    'purchase',
    // Non-purchase credit source (seed, promo, approved admin adjustment).
    'grant',
    'spend',
    'refund',
    'reserve',
    'consume',
    'release',
];
exports.COMPENSATION_TYPES = ['cash', 'barter', 'hybrid'];
exports.proposalStatusSchema = zod_1.z.enum(exports.PROPOSAL_STATUSES);
exports.CONTACT_REQUEST_STATUSES = ['open', 'withdrawn', 'declined'];
exports.contactRequestStatusSchema = zod_1.z.enum(exports.CONTACT_REQUEST_STATUSES);
/**
 * The gated field set — CLAUDE.md Section 2. These are the ONLY values a
 * ContactReveal may ever grant, and the only fields excluded from every default
 * projection. Adding a field here means auditing every creator-facing query.
 */
exports.SHAREABLE_CONTACT_FIELDS = ['phone', 'email', 'handle'];
exports.shareableContactFieldSchema = zod_1.z.enum(exports.SHAREABLE_CONTACT_FIELDS);
exports.CONTACT_REVEAL_METHODS = ['auto', 'manual', 'creator-initiated'];
exports.contactRevealMethodSchema = zod_1.z.enum(exports.CONTACT_REVEAL_METHODS);
exports.SUBSCRIPTION_PLANS = ['starter', 'growth', 'scale'];
exports.subscriptionPlanSchema = zod_1.z.enum(exports.SUBSCRIPTION_PLANS);
/**
 * Platforms a creator can connect. Follower counts come from these via OAuth
 * and drive the derived tier (Rule 12) — there is no manual entry path.
 */
exports.SOCIAL_PLATFORMS = ['instagram', 'youtube'];
exports.socialPlatformSchema = zod_1.z.enum(exports.SOCIAL_PLATFORMS);
exports.SOCIAL_PLATFORM_LABELS = {
    instagram: 'Instagram',
    youtube: 'YouTube',
};
exports.CREATOR_SORTS = ['relevance', 'followers', 'engagement', 'newest'];
exports.creatorSortSchema = zod_1.z.enum(exports.CREATOR_SORTS);
exports.THREAD_TYPES = ['proposal', 'contact-request'];
exports.threadTypeSchema = zod_1.z.enum(exports.THREAD_TYPES);
//# sourceMappingURL=enums.js.map