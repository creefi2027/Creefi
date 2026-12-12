"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordSchema = exports.adminAccountSearchSchema = exports.socialAuthorizeQuerySchema = exports.deleteAccountSchema = exports.changePasswordSchema = exports.brandDirectoryQuerySchema = exports.brandProfileUpdateSchema = exports.GSTIN_PATTERN = exports.proposalListSchema = exports.createEscrowSchema = exports.paymentConfirmSchema = exports.subscriptionCheckoutSchema = exports.purchaseCreditsSchema = exports.postMessageSchema = exports.threadParamsSchema = exports.createContactRequestSchema = exports.shareContactSchema = exports.creatorContactUpdateSchema = exports.counterofferSchema = exports.idempotencyKeySchema = exports.proposalIdParamSchema = exports.createProposalSchema = exports.socialDisconnectSchema = exports.socialConnectSchema = exports.creatorProfileUpdateSchema = exports.creatorSearchSchema = exports.loginSchema = exports.signupSchema = exports.passwordSchema = exports.inboxListSchema = exports.paginationSchema = exports.objectIdSchema = void 0;
const zod_1 = require("zod");
const pricing_1 = require("./pricing");
const enums_1 = require("./enums");
/** A 24-char hex Mongo ObjectId, validated before it ever reaches Mongoose. */
exports.objectIdSchema = zod_1.z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'must be a valid ObjectId');
exports.paginationSchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
exports.inboxListSchema = exports.paginationSchema.extend({
    status: enums_1.proposalStatusSchema.optional(),
});
/* ---------------------------------------------------------------- auth ---- */
exports.passwordSchema = zod_1.z
    .string()
    .min(10, 'password must be at least 10 characters')
    .max(200, 'password must be at most 200 characters');
/**
 * DPDP Act 2023 (CLAUDE.md Section 11): consent is captured at signup as a
 * stored record, purpose-limited to matchmaking. A signup without explicit
 * consent is rejected — the checkbox is not decorative.
 */
const consentField = zod_1.z.literal(true, {
    errorMap: () => ({ message: 'consent to matchmaking is required to create an account' }),
});
const signupBase = {
    email: zod_1.z.string().email().toLowerCase().trim(),
    password: exports.passwordSchema,
    consentToMatchmaking: consentField,
};
/**
 * Role is the discriminant, and 'admin' is absent from both branches by
 * construction — admin accounts are seeded, never self-registered.
 */
exports.signupSchema = zod_1.z.discriminatedUnion('role', [
    zod_1.z.object({
        ...signupBase,
        role: zod_1.z.literal('creator'),
        displayName: zod_1.z.string().min(2).max(80).trim(),
    }),
    zod_1.z.object({
        ...signupBase,
        role: zod_1.z.literal('brand'),
        companyName: zod_1.z.string().min(2).max(160).trim(),
        city: zod_1.z.string().min(2).max(80).trim(),
        industryCategory: zod_1.z.string().min(2).max(80).trim(),
    }),
]);
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email().toLowerCase().trim(),
    password: zod_1.z.string().min(1, 'password is required'),
});
/* ------------------------------------------------------------- creators ---- */
/** Query strings only ever carry text, so booleans arrive as "true"/"false". */
const queryBool = zod_1.z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional();
exports.creatorSearchSchema = exports.paginationSchema.extend({
    q: zod_1.z.string().trim().max(120).optional(),
    tier: enums_1.tierSchema.optional(),
    category: enums_1.categorySchema.optional(),
    city: zod_1.z.string().trim().max(80).optional(),
    barterOpen: queryBool,
    verifiedOnly: queryBool,
    sort: enums_1.creatorSortSchema.default('relevance'),
});
/**
 * Creator profile update. Note what is absent and must stay absent: tier,
 * followerCount, engagementRate, verifiedBadge, and every contact field.
 * Those are either OAuth-derived (CLAUDE.md Rule 12) or admin-controlled.
 * `.strict()` makes an attempt to send them a 400 rather than a silent no-op.
 */
exports.creatorProfileUpdateSchema = zod_1.z
    .object({
    displayName: zod_1.z.string().min(2).max(80).trim().optional(),
    bio: zod_1.z.string().max(600).trim().optional(),
    categories: zod_1.z
        .array(enums_1.categorySchema)
        .max(enums_1.MAX_CATEGORIES_PER_CREATOR, `at most ${enums_1.MAX_CATEGORIES_PER_CREATOR} categories`)
        .refine((c) => new Set(c).size === c.length, 'categories must be unique')
        .optional(),
    barterOpen: zod_1.z.boolean().optional(),
    autoShareContact: zod_1.z.boolean().optional(),
    portfolioUrls: zod_1.z.array(zod_1.z.string().url()).max(12).optional(),
    city: zod_1.z.string().max(80).trim().optional(),
})
    .strict();
/**
 * OAuth connect. The client sends only the authorization code it received from
 * the provider — never a follower count, never a handle. Both are read from the
 * provider's API server-side, which is what makes the tier non-self-reported
 * (Rule 12).
 */
exports.socialConnectSchema = zod_1.z.object({
    platform: enums_1.socialPlatformSchema,
    code: zod_1.z.string().min(10, 'authorization code is required').max(2048),
    redirectUri: zod_1.z.string().url(),
});
exports.socialDisconnectSchema = zod_1.z.object({ platform: enums_1.socialPlatformSchema });
/* ------------------------------------------------------------ proposals ---- */
exports.createProposalSchema = zod_1.z.object({
    creatorId: exports.objectIdSchema,
    briefText: zod_1.z.string().min(20, 'brief must be at least 20 characters').max(2000).trim(),
});
exports.proposalIdParamSchema = zod_1.z.object({ id: exports.objectIdSchema });
/** Idempotency-Key header for POST /api/proposals (V2 Section 12). */
exports.idempotencyKeySchema = zod_1.z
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
exports.counterofferSchema = zod_1.z
    .object({
    compensationType: zod_1.z.enum(['cash', 'barter', 'hybrid']),
    cashPaise: zod_1.z.number().int().positive().max(1_000_000_000).optional(),
    barterDescription: zod_1.z.string().trim().min(10).max(500).optional(),
    deliverables: zod_1.z.string().trim().min(10, 'describe the deliverables').max(1000),
    deliveryDays: zod_1.z.number().int().min(1).max(365),
    validDays: zod_1.z.number().int().min(1).max(30),
    message: zod_1.z.string().trim().min(20, 'say what you want to discuss').max(2000),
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
/* ------------------------------------------------------ contact control ---- */
/**
 * The creator's own contact details — the values a ContactReveal hands over
 * (CLAUDE.md Section 2). Written only by the creator, through its own route,
 * so the general profile PATCH never carries a gated field. `null` clears one.
 * Phone is Indian mobile or E.164; spaces and dashes are stripped first.
 */
exports.creatorContactUpdateSchema = zod_1.z
    .object({
    phone: zod_1.z
        .union([
        zod_1.z
            .string()
            .trim()
            .transform((v) => v.replace(/[\s-]/g, ''))
            .pipe(zod_1.z.string().regex(/^(\+91[6-9]\d{9}|[6-9]\d{9}|\+[1-9]\d{7,14})$/, 'enter a 10-digit Indian mobile or a +country number')),
        zod_1.z.null(),
    ])
        .optional(),
    email: zod_1.z.union([zod_1.z.string().trim().toLowerCase().email().max(254), zod_1.z.null()]).optional(),
})
    .strict()
    .refine((v) => v.phone !== undefined || v.email !== undefined, 'send phone or email');
exports.shareContactSchema = zod_1.z.object({
    sharedFields: zod_1.z
        .array(enums_1.shareableContactFieldSchema)
        .min(1, 'share at least one field')
        .refine((f) => new Set(f).size === f.length, 'fields must be unique'),
});
exports.createContactRequestSchema = zod_1.z.object({
    brandId: exports.objectIdSchema,
    messageText: zod_1.z.string().min(10).max(2000).trim(),
});
/* ------------------------------------------------------------------ chat ---- */
exports.threadParamsSchema = zod_1.z.object({
    threadType: enums_1.threadTypeSchema,
    threadId: exports.objectIdSchema,
});
exports.postMessageSchema = zod_1.z.object({
    text: zod_1.z.string().min(1).max(4000).trim(),
});
/* -------------------------------------------------------------- payments ---- */
/**
 * The client names a pack, never a price. A client-supplied amount is a
 * client-chosen price (CLAUDE.md Section 6.7).
 */
exports.purchaseCreditsSchema = zod_1.z.object({ packId: pricing_1.creditPackIdSchema });
exports.subscriptionCheckoutSchema = zod_1.z.object({ plan: pricing_1.planSchema });
/** Razorpay's client-side handler returns these three; all are verified server-side. */
exports.paymentConfirmSchema = zod_1.z.object({
    razorpayOrderId: zod_1.z.string().min(1),
    razorpayPaymentId: zod_1.z.string().min(1),
    razorpaySignature: zod_1.z.string().min(1),
});
exports.createEscrowSchema = zod_1.z.object({
    proposalId: exports.objectIdSchema,
    amountPaise: zod_1.z.number().int().positive().max(100_000_000),
});
exports.proposalListSchema = exports.paginationSchema.extend({
    status: enums_1.proposalStatusSchema.optional(),
});
/* ------------------------------------------------ portal completion (2026-12-11) ---- */
/** GSTIN: 2-digit state, 10-char PAN, entity, Z, checksum. Empty clears it. */
exports.GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
exports.brandProfileUpdateSchema = zod_1.z
    .object({
    companyName: zod_1.z.string().trim().min(2).max(160).optional(),
    city: zod_1.z.string().trim().min(2).max(80).optional(),
    industryCategory: zod_1.z.string().trim().min(2).max(80).optional(),
    gstNumber: zod_1.z
        .string()
        .trim()
        .toUpperCase()
        .refine((v) => v === '' || exports.GSTIN_PATTERN.test(v), 'enter a valid 15-character GSTIN')
        .optional(),
    openToCreatorOutreach: zod_1.z.boolean().optional(),
})
    .strict();
exports.brandDirectoryQuerySchema = zod_1.z.object({
    q: zod_1.z.string().trim().max(80).optional(),
    industry: zod_1.z.string().trim().max(80).optional(),
    city: zod_1.z.string().trim().max(80).optional(),
    page: zod_1.z.coerce.number().int().min(1).max(500).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(20),
});
exports.changePasswordSchema = zod_1.z
    .object({
    currentPassword: zod_1.z.string().min(1, 'enter your current password').max(200),
    newPassword: exports.passwordSchema,
})
    .strict()
    .refine((v) => v.currentPassword !== v.newPassword, {
    message: 'the new password must differ from the current one',
    path: ['newPassword'],
});
exports.deleteAccountSchema = zod_1.z
    .object({
    password: zod_1.z.string().min(1, 'enter your password').max(200),
    confirm: zod_1.z.literal('DELETE', { errorMap: () => ({ message: 'type DELETE to confirm' }) }),
})
    .strict();
exports.socialAuthorizeQuerySchema = zod_1.z.object({
    platform: zod_1.z.enum(['instagram', 'youtube']),
    redirectUri: zod_1.z.string().url().max(500),
    state: zod_1.z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
});
/* ------------------------------------------------------- admin accounts ---- */
/** Admin account lookup. Search is by sign-in email only — never by contact fields. */
exports.adminAccountSearchSchema = zod_1.z.object({
    q: zod_1.z.string().trim().max(120).optional(),
    role: zod_1.z.enum(['brand', 'creator', 'admin']).optional(),
    page: zod_1.z.coerce.number().int().min(1).max(500).default(1),
});
/**
 * Redeeming a support-issued reset link. The token is 32 random bytes,
 * base64url — 43 characters. Only its SHA-256 is stored.
 */
exports.resetPasswordSchema = zod_1.z.object({
    token: zod_1.z.string().regex(/^[A-Za-z0-9_-]{43}$/, 'this reset link is not valid'),
    password: exports.passwordSchema,
});
//# sourceMappingURL=schemas.js.map