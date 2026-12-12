import { z } from 'zod';
import { type ProposalStatus } from './enums';
/** A 24-char hex Mongo ObjectId, validated before it ever reaches Mongoose. */
export declare const objectIdSchema: z.ZodString;
export declare const paginationSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
}, {
    page?: number | undefined;
    limit?: number | undefined;
}>;
export type PaginationInput = z.infer<typeof paginationSchema>;
export declare const inboxListSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
} & {
    status: z.ZodOptional<z.ZodEnum<["sent", "countered", "accepted", "declined", "expired", "withdrawn", "cancelled"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    status?: "sent" | "countered" | "accepted" | "declined" | "expired" | "withdrawn" | "cancelled" | undefined;
}, {
    page?: number | undefined;
    limit?: number | undefined;
    status?: "sent" | "countered" | "accepted" | "declined" | "expired" | "withdrawn" | "cancelled" | undefined;
}>;
export type InboxListInput = z.infer<typeof inboxListSchema>;
export declare const passwordSchema: z.ZodString;
/**
 * Role is the discriminant, and 'admin' is absent from both branches by
 * construction — admin accounts are seeded, never self-registered.
 */
export declare const signupSchema: z.ZodDiscriminatedUnion<"role", [z.ZodObject<{
    role: z.ZodLiteral<"creator">;
    displayName: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    consentToMatchmaking: z.ZodLiteral<true>;
}, "strip", z.ZodTypeAny, {
    email: string;
    role: "creator";
    displayName: string;
    password: string;
    consentToMatchmaking: true;
}, {
    email: string;
    role: "creator";
    displayName: string;
    password: string;
    consentToMatchmaking: true;
}>, z.ZodObject<{
    role: z.ZodLiteral<"brand">;
    companyName: z.ZodString;
    city: z.ZodString;
    industryCategory: z.ZodString;
    email: z.ZodString;
    password: z.ZodString;
    consentToMatchmaking: z.ZodLiteral<true>;
}, "strip", z.ZodTypeAny, {
    email: string;
    role: "brand";
    password: string;
    consentToMatchmaking: true;
    companyName: string;
    city: string;
    industryCategory: string;
}, {
    email: string;
    role: "brand";
    password: string;
    consentToMatchmaking: true;
    companyName: string;
    city: string;
    industryCategory: string;
}>]>;
export declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export declare const creatorSearchSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
} & {
    q: z.ZodOptional<z.ZodString>;
    tier: z.ZodOptional<z.ZodEnum<["nano", "micro", "mid", "macro", "mega"]>>;
    category: z.ZodOptional<z.ZodEnum<[string, ...string[]]>>;
    city: z.ZodOptional<z.ZodString>;
    barterOpen: z.ZodOptional<z.ZodEffects<z.ZodEnum<["true", "false"]>, boolean, "true" | "false">>;
    verifiedOnly: z.ZodOptional<z.ZodEffects<z.ZodEnum<["true", "false"]>, boolean, "true" | "false">>;
    sort: z.ZodDefault<z.ZodEnum<["relevance", "followers", "engagement", "newest"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    sort: "relevance" | "followers" | "engagement" | "newest";
    city?: string | undefined;
    q?: string | undefined;
    tier?: "nano" | "micro" | "mid" | "macro" | "mega" | undefined;
    category?: string | undefined;
    barterOpen?: boolean | undefined;
    verifiedOnly?: boolean | undefined;
}, {
    page?: number | undefined;
    limit?: number | undefined;
    sort?: "relevance" | "followers" | "engagement" | "newest" | undefined;
    city?: string | undefined;
    q?: string | undefined;
    tier?: "nano" | "micro" | "mid" | "macro" | "mega" | undefined;
    category?: string | undefined;
    barterOpen?: "true" | "false" | undefined;
    verifiedOnly?: "true" | "false" | undefined;
}>;
/**
 * Creator profile update. Note what is absent and must stay absent: tier,
 * followerCount, engagementRate, verifiedBadge, and every contact field.
 * Those are either OAuth-derived (CLAUDE.md Rule 12) or admin-controlled.
 * `.strict()` makes an attempt to send them a 400 rather than a silent no-op.
 */
export declare const creatorProfileUpdateSchema: z.ZodObject<{
    displayName: z.ZodOptional<z.ZodString>;
    bio: z.ZodOptional<z.ZodString>;
    categories: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEnum<[string, ...string[]]>, "many">, string[], string[]>>;
    barterOpen: z.ZodOptional<z.ZodBoolean>;
    autoShareContact: z.ZodOptional<z.ZodBoolean>;
    portfolioUrls: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    city: z.ZodOptional<z.ZodString>;
}, "strict", z.ZodTypeAny, {
    displayName?: string | undefined;
    city?: string | undefined;
    barterOpen?: boolean | undefined;
    bio?: string | undefined;
    categories?: string[] | undefined;
    autoShareContact?: boolean | undefined;
    portfolioUrls?: string[] | undefined;
}, {
    displayName?: string | undefined;
    city?: string | undefined;
    barterOpen?: boolean | undefined;
    bio?: string | undefined;
    categories?: string[] | undefined;
    autoShareContact?: boolean | undefined;
    portfolioUrls?: string[] | undefined;
}>;
/**
 * OAuth connect. The client sends only the authorization code it received from
 * the provider — never a follower count, never a handle. Both are read from the
 * provider's API server-side, which is what makes the tier non-self-reported
 * (Rule 12).
 */
export declare const socialConnectSchema: z.ZodObject<{
    platform: z.ZodEnum<["instagram", "youtube"]>;
    code: z.ZodString;
    redirectUri: z.ZodString;
}, "strip", z.ZodTypeAny, {
    code: string;
    platform: "instagram" | "youtube";
    redirectUri: string;
}, {
    code: string;
    platform: "instagram" | "youtube";
    redirectUri: string;
}>;
export declare const socialDisconnectSchema: z.ZodObject<{
    platform: z.ZodEnum<["instagram", "youtube"]>;
}, "strip", z.ZodTypeAny, {
    platform: "instagram" | "youtube";
}, {
    platform: "instagram" | "youtube";
}>;
export declare const createProposalSchema: z.ZodObject<{
    creatorId: z.ZodString;
    briefText: z.ZodString;
}, "strip", z.ZodTypeAny, {
    creatorId: string;
    briefText: string;
}, {
    creatorId: string;
    briefText: string;
}>;
export declare const proposalIdParamSchema: z.ZodObject<{
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
}, {
    id: string;
}>;
/** Idempotency-Key header for POST /api/proposals (V2 Section 12). */
export declare const idempotencyKeySchema: z.ZodString;
/**
 * A valid counteroffer — V2 Section 2.3: "a specific revision of
 * price/compensation, deliverables and timing, with expiry and an explicit
 * intent to discuss. No placeholder responses or text-only spam."
 * It consumes the reserved credit, so every part is mandatory and structured.
 */
export declare const counterofferSchema: z.ZodEffects<z.ZodObject<{
    compensationType: z.ZodEnum<["cash", "barter", "hybrid"]>;
    cashPaise: z.ZodOptional<z.ZodNumber>;
    barterDescription: z.ZodOptional<z.ZodString>;
    deliverables: z.ZodString;
    deliveryDays: z.ZodNumber;
    validDays: z.ZodNumber;
    message: z.ZodString;
}, "strict", z.ZodTypeAny, {
    message: string;
    compensationType: "cash" | "barter" | "hybrid";
    deliverables: string;
    deliveryDays: number;
    validDays: number;
    cashPaise?: number | undefined;
    barterDescription?: string | undefined;
}, {
    message: string;
    compensationType: "cash" | "barter" | "hybrid";
    deliverables: string;
    deliveryDays: number;
    validDays: number;
    cashPaise?: number | undefined;
    barterDescription?: string | undefined;
}>, {
    message: string;
    compensationType: "cash" | "barter" | "hybrid";
    deliverables: string;
    deliveryDays: number;
    validDays: number;
    cashPaise?: number | undefined;
    barterDescription?: string | undefined;
}, {
    message: string;
    compensationType: "cash" | "barter" | "hybrid";
    deliverables: string;
    deliveryDays: number;
    validDays: number;
    cashPaise?: number | undefined;
    barterDescription?: string | undefined;
}>;
export type CounterofferInput = z.infer<typeof counterofferSchema>;
/**
 * The creator's own contact details — the values a ContactReveal hands over
 * (CLAUDE.md Section 2). Written only by the creator, through its own route,
 * so the general profile PATCH never carries a gated field. `null` clears one.
 * Phone is Indian mobile or E.164; spaces and dashes are stripped first.
 */
export declare const creatorContactUpdateSchema: z.ZodEffects<z.ZodObject<{
    phone: z.ZodOptional<z.ZodUnion<[z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, z.ZodNull]>>;
    email: z.ZodOptional<z.ZodUnion<[z.ZodString, z.ZodNull]>>;
}, "strict", z.ZodTypeAny, {
    phone?: string | null | undefined;
    email?: string | null | undefined;
}, {
    phone?: string | null | undefined;
    email?: string | null | undefined;
}>, {
    phone?: string | null | undefined;
    email?: string | null | undefined;
}, {
    phone?: string | null | undefined;
    email?: string | null | undefined;
}>;
export declare const shareContactSchema: z.ZodObject<{
    sharedFields: z.ZodEffects<z.ZodArray<z.ZodEnum<["phone", "email", "handle"]>, "many">, ("phone" | "email" | "handle")[], ("phone" | "email" | "handle")[]>;
}, "strip", z.ZodTypeAny, {
    sharedFields: ("phone" | "email" | "handle")[];
}, {
    sharedFields: ("phone" | "email" | "handle")[];
}>;
export declare const createContactRequestSchema: z.ZodObject<{
    brandId: z.ZodString;
    messageText: z.ZodString;
}, "strip", z.ZodTypeAny, {
    brandId: string;
    messageText: string;
}, {
    brandId: string;
    messageText: string;
}>;
export declare const threadParamsSchema: z.ZodObject<{
    threadType: z.ZodEnum<["proposal", "contact-request"]>;
    threadId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    threadType: "proposal" | "contact-request";
    threadId: string;
}, {
    threadType: "proposal" | "contact-request";
    threadId: string;
}>;
export declare const postMessageSchema: z.ZodObject<{
    text: z.ZodString;
}, "strip", z.ZodTypeAny, {
    text: string;
}, {
    text: string;
}>;
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreatorSearchInput = z.infer<typeof creatorSearchSchema>;
export type CreatorProfileUpdateInput = z.infer<typeof creatorProfileUpdateSchema>;
export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type ShareContactInput = z.infer<typeof shareContactSchema>;
export type CreatorContactUpdateInput = z.infer<typeof creatorContactUpdateSchema>;
export type CreateContactRequestInput = z.infer<typeof createContactRequestSchema>;
export type PostMessageInput = z.infer<typeof postMessageSchema>;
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
    platforms: string[];
    contact: {
        phone?: string;
        email?: string;
        handle?: string;
    } | null;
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
/**
 * The client names a pack, never a price. A client-supplied amount is a
 * client-chosen price (CLAUDE.md Section 6.7).
 */
export declare const purchaseCreditsSchema: z.ZodObject<{
    packId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    packId: string;
}, {
    packId: string;
}>;
export declare const subscriptionCheckoutSchema: z.ZodObject<{
    plan: z.ZodEnum<["starter", "growth", "scale"]>;
}, "strip", z.ZodTypeAny, {
    plan: "starter" | "growth" | "scale";
}, {
    plan: "starter" | "growth" | "scale";
}>;
/** Razorpay's client-side handler returns these three; all are verified server-side. */
export declare const paymentConfirmSchema: z.ZodObject<{
    razorpayOrderId: z.ZodString;
    razorpayPaymentId: z.ZodString;
    razorpaySignature: z.ZodString;
}, "strip", z.ZodTypeAny, {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}, {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}>;
export declare const createEscrowSchema: z.ZodObject<{
    proposalId: z.ZodString;
    amountPaise: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    proposalId: string;
    amountPaise: number;
}, {
    proposalId: string;
    amountPaise: number;
}>;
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
    contact: {
        phone?: string;
        email?: string;
        handle?: string;
    } | null;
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
export declare const proposalListSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
} & {
    status: z.ZodOptional<z.ZodEnum<["sent", "countered", "accepted", "declined", "expired", "withdrawn", "cancelled"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    status?: "sent" | "countered" | "accepted" | "declined" | "expired" | "withdrawn" | "cancelled" | undefined;
}, {
    page?: number | undefined;
    limit?: number | undefined;
    status?: "sent" | "countered" | "accepted" | "declined" | "expired" | "withdrawn" | "cancelled" | undefined;
}>;
export type ProposalListInput = z.infer<typeof proposalListSchema>;
/** GSTIN: 2-digit state, 10-char PAN, entity, Z, checksum. Empty clears it. */
export declare const GSTIN_PATTERN: RegExp;
export declare const brandProfileUpdateSchema: z.ZodObject<{
    companyName: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
    industryCategory: z.ZodOptional<z.ZodString>;
    gstNumber: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    openToCreatorOutreach: z.ZodOptional<z.ZodBoolean>;
}, "strict", z.ZodTypeAny, {
    companyName?: string | undefined;
    city?: string | undefined;
    industryCategory?: string | undefined;
    gstNumber?: string | undefined;
    openToCreatorOutreach?: boolean | undefined;
}, {
    companyName?: string | undefined;
    city?: string | undefined;
    industryCategory?: string | undefined;
    gstNumber?: string | undefined;
    openToCreatorOutreach?: boolean | undefined;
}>;
export type BrandProfileUpdateInput = z.infer<typeof brandProfileUpdateSchema>;
export declare const brandDirectoryQuerySchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    industry: z.ZodOptional<z.ZodString>;
    city: z.ZodOptional<z.ZodString>;
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    city?: string | undefined;
    q?: string | undefined;
    industry?: string | undefined;
}, {
    page?: number | undefined;
    limit?: number | undefined;
    city?: string | undefined;
    q?: string | undefined;
    industry?: string | undefined;
}>;
export type BrandDirectoryQuery = z.infer<typeof brandDirectoryQuerySchema>;
export declare const changePasswordSchema: z.ZodEffects<z.ZodObject<{
    currentPassword: z.ZodString;
    newPassword: z.ZodString;
}, "strict", z.ZodTypeAny, {
    currentPassword: string;
    newPassword: string;
}, {
    currentPassword: string;
    newPassword: string;
}>, {
    currentPassword: string;
    newPassword: string;
}, {
    currentPassword: string;
    newPassword: string;
}>;
export declare const deleteAccountSchema: z.ZodObject<{
    password: z.ZodString;
    confirm: z.ZodLiteral<"DELETE">;
}, "strict", z.ZodTypeAny, {
    password: string;
    confirm: "DELETE";
}, {
    password: string;
    confirm: "DELETE";
}>;
export declare const socialAuthorizeQuerySchema: z.ZodObject<{
    platform: z.ZodEnum<["instagram", "youtube"]>;
    redirectUri: z.ZodString;
    state: z.ZodString;
}, "strip", z.ZodTypeAny, {
    platform: "instagram" | "youtube";
    redirectUri: string;
    state: string;
}, {
    platform: "instagram" | "youtube";
    redirectUri: string;
    state: string;
}>;
/** Inbox/thread list item shared by both portals. Names only — never contact. */
export interface ThreadSummary {
    threadType: 'proposal' | 'contact-request';
    threadId: string;
    counterpart: {
        id: string;
        name: string;
        tier?: string;
    };
    /** Who started it: a brand's accepted proposal, or a creator's outreach. */
    origin: 'brand-proposal' | 'creator-outreach';
    lastMessage?: {
        text: string;
        fromMe: boolean;
        createdAt: string;
    };
    updatedAt: string;
}
/** Admin account lookup. Search is by sign-in email only — never by contact fields. */
export declare const adminAccountSearchSchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodEnum<["brand", "creator", "admin"]>>;
    page: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    role?: "brand" | "creator" | "admin" | undefined;
    q?: string | undefined;
}, {
    page?: number | undefined;
    role?: "brand" | "creator" | "admin" | undefined;
    q?: string | undefined;
}>;
/**
 * Redeeming a support-issued reset link. The token is 32 random bytes,
 * base64url — 43 characters. Only its SHA-256 is stored.
 */
export declare const resetPasswordSchema: z.ZodObject<{
    token: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    password: string;
    token: string;
}, {
    password: string;
    token: string;
}>;
export type AdminAccountSearchInput = z.infer<typeof adminAccountSearchSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
//# sourceMappingURL=schemas.d.ts.map