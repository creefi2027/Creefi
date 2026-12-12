import { z } from 'zod';
import { creditPackIdSchema, planSchema } from './pricing';
import {
  categorySchema,
  creatorSortSchema,
  MAX_CATEGORIES_PER_CREATOR,
  proposalStatusSchema,
  shareableContactFieldSchema,
  socialPlatformSchema,
  threadTypeSchema,
  tierSchema,
  type ProposalStatus,
} from './enums';

/** A 24-char hex Mongo ObjectId, validated before it ever reaches Mongoose. */
export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'must be a valid ObjectId');

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export const inboxListSchema = paginationSchema.extend({
  status: proposalStatusSchema.optional(),
});
export type InboxListInput = z.infer<typeof inboxListSchema>;

/* ---------------------------------------------------------------- auth ---- */

export const passwordSchema = z
  .string()
  .min(10, 'password must be at least 10 characters')
  .max(200, 'password must be at most 200 characters');

/**
 * DPDP Act 2023 (CLAUDE.md Section 11): consent is captured at signup as a
 * stored record, purpose-limited to matchmaking. A signup without explicit
 * consent is rejected — the checkbox is not decorative.
 */
const consentField = z.literal(true, {
  errorMap: () => ({ message: 'consent to matchmaking is required to create an account' }),
});

const signupBase = {
  email: z.string().email().toLowerCase().trim(),
  password: passwordSchema,
  consentToMatchmaking: consentField,
};

/**
 * Role is the discriminant, and 'admin' is absent from both branches by
 * construction — admin accounts are seeded, never self-registered.
 */
export const signupSchema = z.discriminatedUnion('role', [
  z.object({
    ...signupBase,
    role: z.literal('creator'),
    displayName: z.string().min(2).max(80).trim(),
  }),
  z.object({
    ...signupBase,
    role: z.literal('brand'),
    companyName: z.string().min(2).max(160).trim(),
    city: z.string().min(2).max(80).trim(),
    industryCategory: z.string().min(2).max(80).trim(),
  }),
]);

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1, 'password is required'),
});

/* ------------------------------------------------------------- creators ---- */

/** Query strings only ever carry text, so booleans arrive as "true"/"false". */
const queryBool = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

export const creatorSearchSchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
  tier: tierSchema.optional(),
  category: categorySchema.optional(),
  city: z.string().trim().max(80).optional(),
  barterOpen: queryBool,
  verifiedOnly: queryBool,
  sort: creatorSortSchema.default('relevance'),
});

/**
 * Creator profile update. Note what is absent and must stay absent: tier,
 * followerCount, engagementRate, verifiedBadge, and every contact field.
 * Those are either OAuth-derived (CLAUDE.md Rule 12) or admin-controlled.
 * `.strict()` makes an attempt to send them a 400 rather than a silent no-op.
 */
export const creatorProfileUpdateSchema = z
  .object({
    displayName: z.string().min(2).max(80).trim().optional(),
    bio: z.string().max(600).trim().optional(),
    categories: z
      .array(categorySchema)
      .max(MAX_CATEGORIES_PER_CREATOR, `at most ${MAX_CATEGORIES_PER_CREATOR} categories`)
      .refine((c) => new Set(c).size === c.length, 'categories must be unique')
      .optional(),
    barterOpen: z.boolean().optional(),
    autoShareContact: z.boolean().optional(),
    portfolioUrls: z.array(z.string().url()).max(12).optional(),
    city: z.string().max(80).trim().optional(),
  })
  .strict();

/**
 * OAuth connect. The client sends only the authorization code it received from
 * the provider — never a follower count, never a handle. Both are read from the
 * provider's API server-side, which is what makes the tier non-self-reported
 * (Rule 12).
 */
export const socialConnectSchema = z.object({
  platform: socialPlatformSchema,
  code: z.string().min(10, 'authorization code is required').max(2048),
  redirectUri: z.string().url(),
});

export const socialDisconnectSchema = z.object({ platform: socialPlatformSchema });

/* ------------------------------------------------------------ proposals ---- */

export const createProposalSchema = z.object({
  creatorId: objectIdSchema,
  briefText: z.string().min(20, 'brief must be at least 20 characters').max(2000).trim(),
});

export const proposalIdParamSchema = z.object({ id: objectIdSchema });

/** Idempotency-Key header for POST /api/proposals (V2 Section 12). */
export const idempotencyKeySchema = z
  .string()
  .min(8, 'Idempotency-Key must be at least 8 characters')
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, 'Idempotency-Key may contain letters, digits, - and _ only');

/**
 * A valid counteroffer — V2 Section 2.3: "a specific revision of
 * price/compensation, deliverables and timing, with expiry and an explicit
 * intent to discuss. No placeholder responses or text-only spam."
 * It consumes the reserved credit, so every part is mandatory and structured.
 */
export const counterofferSchema = z
  .object({
    compensationType: z.enum(['cash', 'barter', 'hybrid']),
    cashPaise: z.number().int().positive().max(1_000_000_000).optional(),
    barterDescription: z.string().trim().min(10).max(500).optional(),
    deliverables: z.string().trim().min(10, 'describe the deliverables').max(1000),
    deliveryDays: z.number().int().min(1).max(365),
    validDays: z.number().int().min(1).max(30),
    message: z.string().trim().min(20, 'say what you want to discuss').max(2000),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.compensationType !== 'barter' && v.cashPaise === undefined) {
      ctx.addIssue({ code: 'custom', path: ['cashPaise'], message: 'cash amount is required' });
    }
    if (v.compensationType !== 'cash' && v.barterDescription === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['barterDescription'],
        message: 'describe the barter value',
      });
    }
  });
export type CounterofferInput = z.infer<typeof counterofferSchema>;

/* ------------------------------------------------------ contact control ---- */

/**
 * The creator's own contact details — the values a ContactReveal hands over
 * (CLAUDE.md Section 2). Written only by the creator, through its own route,
 * so the general profile PATCH never carries a gated field. `null` clears one.
 * Phone is Indian mobile or E.164; spaces and dashes are stripped first.
 */
export const creatorContactUpdateSchema = z
  .object({
    phone: z
      .union([
        z
          .string()
          .trim()
          .transform((v) => v.replace(/[\s-]/g, ''))
          .pipe(z.string().regex(/^(\+91[6-9]\d{9}|[6-9]\d{9}|\+[1-9]\d{7,14})$/, 'enter a 10-digit Indian mobile or a +country number')),
        z.null(),
      ])
      .optional(),
    email: z.union([z.string().trim().toLowerCase().email().max(254), z.null()]).optional(),
  })
  .strict()
  .refine((v) => v.phone !== undefined || v.email !== undefined, 'send phone or email');

export const shareContactSchema = z.object({
  sharedFields: z
    .array(shareableContactFieldSchema)
    .min(1, 'share at least one field')
    .refine((f) => new Set(f).size === f.length, 'fields must be unique'),
});

export const createContactRequestSchema = z.object({
  brandId: objectIdSchema,
  messageText: z.string().min(10).max(2000).trim(),
});

/* ------------------------------------------------------------------ chat ---- */

export const threadParamsSchema = z.object({
  threadType: threadTypeSchema,
  threadId: objectIdSchema,
});

export const postMessageSchema = z.object({
  text: z.string().min(1).max(4000).trim(),
});

/* ----------------------------------------------------------- inferred ---- */

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreatorSearchInput = z.infer<typeof creatorSearchSchema>;
export type CreatorProfileUpdateInput = z.infer<typeof creatorProfileUpdateSchema>;
export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type ShareContactInput = z.infer<typeof shareContactSchema>;
export type CreatorContactUpdateInput = z.infer<typeof creatorContactUpdateSchema>;
export type CreateContactRequestInput = z.infer<typeof createContactRequestSchema>;
export type PostMessageInput = z.infer<typeof postMessageSchema>;

/* ------------------------------------------------- public view contract ---- */

/**
 * The exact shape a brand-role or anonymous caller may receive for a creator.
 * `contact` is null unless a granted ContactReveal exists for that requester
 * (CLAUDE.md Section 2). It is typed as nullable so a forgotten branch is a
 * compile error in the web app rather than a silent leak.
 */
export interface PublicCreator {
  id: string;
  displayName: string;
  bio: string;
  categories: string[];
  tier: string;
  followerCount: number;
  engagementRate: number;
  barterOpen: boolean;
  verifiedBadge: boolean;
  portfolioUrls: string[];
  city?: string;
  platforms: string[]; // platform names only — never the handle
  contact: { phone?: string; email?: string; handle?: string } | null;
}

export interface PublicCreatorList {
  creators: PublicCreator[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/**
 * A creator's view of their own profile. This is the one shape that may carry
 * the creator's own contact values — they are the data subject. It is returned
 * only by GET /api/profile, which is creator-authenticated and scoped to self.
 */
export interface OwnCreatorProfile {
  id: string;
  displayName: string;
  bio: string;
  categories: string[];
  tier: string;
  followerCount: number;
  engagementRate: number;
  barterOpen: boolean;
  autoShareContact: boolean;
  autoShareAllowed: boolean;
  verifiedBadge: boolean;
  portfolioUrls: string[];
  city?: string;
  socialAccounts: Array<{
    platform: string;
    handle: string;
    followerCount: number;
    connectedAt: string;
  }>;
  phone?: string;
  email?: string;
}

export type SocialConnectInput = z.infer<typeof socialConnectSchema>;

/* -------------------------------------------------------------- payments ---- */

/**
 * The client names a pack, never a price. A client-supplied amount is a
 * client-chosen price (CLAUDE.md Section 6.7).
 */
export const purchaseCreditsSchema = z.object({ packId: creditPackIdSchema });

export const subscriptionCheckoutSchema = z.object({ plan: planSchema });

/** Razorpay's client-side handler returns these three; all are verified server-side. */
export const paymentConfirmSchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const createEscrowSchema = z.object({
  proposalId: objectIdSchema,
  amountPaise: z.number().int().positive().max(100_000_000),
});

export type PurchaseCreditsInput = z.infer<typeof purchaseCreditsSchema>;
export type SubscriptionCheckoutInput = z.infer<typeof subscriptionCheckoutSchema>;
export type PaymentConfirmInput = z.infer<typeof paymentConfirmSchema>;
export type CreateEscrowInput = z.infer<typeof createEscrowSchema>;

export interface InvoiceView {
  id: string;
  invoiceNumber: string;
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  gstRate: number;
  placeOfSupply: string;
  issuedAt: string;
}

/* ------------------------------------------------- brand view contracts ---- */

/** The masked creator summary carried on a brand's own proposal. */
export interface ProposalCreatorSummary {
  id: string;
  displayName: string;
  tier: string;
  followerCount: number;
  categories: string[];
  verifiedBadge: boolean;
  city?: string;
}

export interface BrandProposal {
  id: string;
  creator: ProposalCreatorSummary;
  briefText: string;
  status: ProposalStatus;
  creditSpent: number;
  chargePath: 'spend' | 'reserve' | 'free';
  /** Present when the proposal can lapse (protected credits). ISO string. */
  expiresAt?: string;
  counteroffer?: CounterofferView;
  createdAt: string;
  respondedAt?: string;
  /**
   * Null unless this creator granted a ContactReveal to this brand
   * (CLAUDE.md Section 2). Present on the proposal, never on a directory listing.
   */
  contact: { phone?: string; email?: string; handle?: string } | null;
}

export interface BrandProposalList {
  proposals: BrandProposal[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CounterofferView {
  compensationType: 'cash' | 'barter' | 'hybrid';
  cashPaise?: number;
  barterDescription?: string;
  deliverables: string;
  deliveryDays: number;
  message: string;
  validUntil: string;
  createdAt: string;
  /** The brand's answer to the counter (ADR-0006); absent while it is open. */
  decision?: 'accepted' | 'declined';
  decidedAt?: string;
}

/** Non-sensitive switches the web app needs to render the right flow. */
export interface FeatureFlags {
  protectedCredits: boolean;
  autoShare: boolean;
  escrow: boolean;
  creatorOutreach: boolean;
  responseWindowHours: number;
}

export interface CreditTransactionView {
  type: 'purchase' | 'grant' | 'spend' | 'refund' | 'reserve' | 'consume' | 'release';
  amount: number;
  ref?: string;
  createdAt: string;
}

export interface CreditBalance {
  /** Spendable now. */
  balance: number;
  /** Held against pending proposals (protected credits); 0 under V1. */
  reserved: number;
  transactions: CreditTransactionView[];
}

export const proposalListSchema = paginationSchema.extend({
  status: proposalStatusSchema.optional(),
});

export type ProposalListInput = z.infer<typeof proposalListSchema>;

/* ------------------------------------------------ portal completion (2026-12-11) ---- */

/** GSTIN: 2-digit state, 10-char PAN, entity, Z, checksum. Empty clears it. */
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const brandProfileUpdateSchema = z
  .object({
    companyName: z.string().trim().min(2).max(160).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    industryCategory: z.string().trim().min(2).max(80).optional(),
    gstNumber: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === '' || GSTIN_PATTERN.test(v), 'enter a valid 15-character GSTIN')
      .optional(),
    openToCreatorOutreach: z.boolean().optional(),
  })
  .strict();
export type BrandProfileUpdateInput = z.infer<typeof brandProfileUpdateSchema>;

export const brandDirectoryQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  industry: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type BrandDirectoryQuery = z.infer<typeof brandDirectoryQuerySchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'enter your current password').max(200),
    newPassword: passwordSchema,
  })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: 'the new password must differ from the current one',
    path: ['newPassword'],
  });

export const deleteAccountSchema = z
  .object({
    password: z.string().min(1, 'enter your password').max(200),
    confirm: z.literal('DELETE', { errorMap: () => ({ message: 'type DELETE to confirm' }) }),
  })
  .strict();

export const socialAuthorizeQuerySchema = z.object({
  platform: z.enum(['instagram', 'youtube']),
  redirectUri: z.string().url().max(500),
  state: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
});

/** Inbox/thread list item shared by both portals. Names only — never contact. */
export interface ThreadSummary {
  threadType: 'proposal' | 'contact-request';
  threadId: string;
  counterpart: { id: string; name: string; tier?: string };
  /** Who started it: a brand's accepted proposal, or a creator's outreach. */
  origin: 'brand-proposal' | 'creator-outreach';
  lastMessage?: { text: string; fromMe: boolean; createdAt: string };
  updatedAt: string;
}

/* ------------------------------------------------------- admin accounts ---- */

/** Admin account lookup. Search is by sign-in email only — never by contact fields. */
export const adminAccountSearchSchema = z.object({
  q: z.string().trim().max(120).optional(),
  role: z.enum(['brand', 'creator', 'admin']).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
});

/**
 * Redeeming a support-issued reset link. The token is 32 random bytes,
 * base64url — 43 characters. Only its SHA-256 is stored.
 */
export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'this reset link is not valid'),
  password: passwordSchema,
});

export type AdminAccountSearchInput = z.infer<typeof adminAccountSearchSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
