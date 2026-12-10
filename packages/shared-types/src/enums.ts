import { z } from 'zod';

/**
 * Category taxonomy — PRD Section 6.2. This is a closed set: a creator picks up
 * to 3 of these and nothing else. Categories are a filter, not a hierarchy.
 *
 * The slug is what goes in MongoDB and in query strings; the label is the only
 * thing a human ever sees. Never store the label — renaming a label must not
 * require a data migration.
 */
export const CATEGORIES = [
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
] as const;

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as unknown as [string, ...string[]];

export const categorySchema = z.enum(CATEGORY_SLUGS);
export type Category = (typeof CATEGORIES)[number]['slug'];

export const MAX_CATEGORIES_PER_CREATOR = 3;

export const categoryLabel = (slug: string): string =>
  CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;

/** Follower tiers — PRD Section 6.1. Derived from OAuth data, never client-set. */
export const TIERS = ['nano', 'micro', 'mid', 'macro', 'mega'] as const;
export const tierSchema = z.enum(TIERS);
export type Tier = (typeof TIERS)[number];

/** Tiers allowed to switch auto-share on — CLAUDE.md Section 2. */
export const AUTO_SHARE_ELIGIBLE_TIERS: readonly Tier[] = ['nano', 'micro'];

export const ROLES = ['brand', 'creator', 'admin'] as const;
export const roleSchema = z.enum(ROLES);
export type Role = (typeof ROLES)[number];

/**
 * Proposal lifecycle. 'sent' is V2's PENDING and 'accepted' is V2's CONNECTED.
 * 'countered' (ADR-0006): the creator answered with terms; the credit stays
 * locked and chat stays closed until the brand accepts the counter.
 * 'expired', 'withdrawn' and 'cancelled' exist only under
 * FEATURE_PROTECTED_CREDITS (ADR-0002); all three release the reserved credit.
 */
export const PROPOSAL_STATUSES = [
  'sent',
  'countered',
  'accepted',
  'declined',
  'expired',
  'withdrawn',
  'cancelled',
] as const;
/** Open requests: the credit is still locked and the pair cannot be re-requested. */
export const OPEN_PROPOSAL_STATUSES = ['sent', 'countered'] as const;

/** Statuses from which no further transition is allowed. */
export const TERMINAL_PROPOSAL_STATUSES: readonly string[] = [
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
export const PROPOSAL_CHARGE_PATHS = ['spend', 'reserve', 'free'] as const;
export type ProposalChargePath = (typeof PROPOSAL_CHARGE_PATHS)[number];

/** Append-only wallet movements. reserve/consume/release are V2 (ADR-0002). */
export const CREDIT_TRANSACTION_TYPES = [
  'purchase',
  // Non-purchase credit source (seed, promo, approved admin adjustment).
  'grant',
  'spend',
  'refund',
  'reserve',
  'consume',
  'release',
] as const;
export type CreditTransactionType = (typeof CREDIT_TRANSACTION_TYPES)[number];

export const COMPENSATION_TYPES = ['cash', 'barter', 'hybrid'] as const;
export type CompensationType = (typeof COMPENSATION_TYPES)[number];
export const proposalStatusSchema = z.enum(PROPOSAL_STATUSES);
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const CONTACT_REQUEST_STATUSES = ['open', 'withdrawn', 'declined'] as const;
export const contactRequestStatusSchema = z.enum(CONTACT_REQUEST_STATUSES);
export type ContactRequestStatus = (typeof CONTACT_REQUEST_STATUSES)[number];

/**
 * The gated field set — CLAUDE.md Section 2. These are the ONLY values a
 * ContactReveal may ever grant, and the only fields excluded from every default
 * projection. Adding a field here means auditing every creator-facing query.
 */
export const SHAREABLE_CONTACT_FIELDS = ['phone', 'email', 'handle'] as const;
export const shareableContactFieldSchema = z.enum(SHAREABLE_CONTACT_FIELDS);
export type ShareableContactField = (typeof SHAREABLE_CONTACT_FIELDS)[number];

export const CONTACT_REVEAL_METHODS = ['auto', 'manual', 'creator-initiated'] as const;
export const contactRevealMethodSchema = z.enum(CONTACT_REVEAL_METHODS);
export type ContactRevealMethod = (typeof CONTACT_REVEAL_METHODS)[number];

export const SUBSCRIPTION_PLANS = ['starter', 'growth', 'scale'] as const;
export const subscriptionPlanSchema = z.enum(SUBSCRIPTION_PLANS);
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];

/**
 * Platforms a creator can connect. Follower counts come from these via OAuth
 * and drive the derived tier (Rule 12) — there is no manual entry path.
 */
export const SOCIAL_PLATFORMS = ['instagram', 'youtube'] as const;
export const socialPlatformSchema = z.enum(SOCIAL_PLATFORMS);
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const SOCIAL_PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: 'Instagram',
  youtube: 'YouTube',
};

export const CREATOR_SORTS = ['relevance', 'followers', 'engagement', 'newest'] as const;
export const creatorSortSchema = z.enum(CREATOR_SORTS);
export type CreatorSort = (typeof CREATOR_SORTS)[number];

export const THREAD_TYPES = ['proposal', 'contact-request'] as const;
export const threadTypeSchema = z.enum(THREAD_TYPES);
export type ThreadType = (typeof THREAD_TYPES)[number];
