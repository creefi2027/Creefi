import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import {
  CATEGORY_SLUGS,
  MAX_CATEGORIES_PER_CREATOR,
  SOCIAL_PLATFORMS,
  TIERS,
  type Tier,
} from '@creefi/shared-types';

export interface SocialAccount {
  platform: string;
  handle: string;
  followerCount: number;
  connectedAt: Date;
}

export interface CreatorProfileDoc extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  displayName: string;
  bio: string;
  categories: string[];
  tier: Tier;
  followerCount: number;
  engagementRate: number;
  responseScore: number;
  dealCompletionRate: number;
  socialAccounts: SocialAccount[];
  barterOpen: boolean;
  autoShareContact: boolean;
  verifiedBadge: boolean;
  portfolioUrls: string[];
  city?: string;
  // Gated field set — CLAUDE.md Section 2.
  phone?: string;
  email?: string;
  payoutDetails?: { bankAccount: string; ifsc: string };
  /** Set when the account is deleted (DPDP): hidden everywhere, gated fields purged. */
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * The exact projection every public / brand-facing creator query must use.
 * Contact fields are excluded at the query level, not deleted after the fact
 * (CLAUDE.md Section 2). Import this constant instead of retyping the list —
 * a hand-written .select() is how a gated field eventually slips through.
 */
export const PUBLIC_CREATOR_FIELDS =
  'displayName bio categories tier followerCount engagementRate barterOpen verifiedBadge portfolioUrls city socialAccounts.platform';

const SocialAccountSchema = new Schema<SocialAccount>(
  {
    // Stored as the enum slug, never a display label — a stray 'Instagram'
    // alongside 'instagram' would read as two accounts and double the tier.
    platform: { type: String, required: true, trim: true, lowercase: true, enum: SOCIAL_PLATFORMS },
    // The exact handle is a gated field: it is enough to contact a creator off-platform.
    handle: { type: String, required: true, trim: true, select: false },
    followerCount: { type: Number, required: true, min: 0 },
    connectedAt: { type: Date, required: true, default: () => new Date() },
  },
  { _id: false },
);

const CreatorProfileSchema = new Schema<CreatorProfileDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    displayName: { type: String, required: true, trim: true, maxlength: 80 },
    bio: { type: String, default: '', trim: true, maxlength: 600 },
    categories: {
      type: [String],
      enum: CATEGORY_SLUGS,
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= MAX_CATEGORIES_PER_CREATOR && new Set(v).size === v.length,
        message: `at most ${MAX_CATEGORIES_PER_CREATOR} unique categories`,
      },
    },
    // Derived from socialAccounts by the tier sync job — never written from a client payload (Rule 12).
    tier: { type: String, enum: TIERS, required: true, default: 'nano' },
    followerCount: { type: Number, required: true, default: 0, min: 0 },
    engagementRate: { type: Number, required: true, default: 0, min: 0 },
    responseScore: { type: Number, required: true, default: 0, min: 0, max: 1 },
    dealCompletionRate: { type: Number, required: true, default: 0, min: 0, max: 1 },
    socialAccounts: { type: [SocialAccountSchema], default: [] },
    barterOpen: { type: Boolean, default: false },
    autoShareContact: { type: Boolean, default: false },
    verifiedBadge: { type: Boolean, default: false },
    portfolioUrls: { type: [String], default: [] },
    city: { type: String, trim: true, maxlength: 80 },

    // Gated below. `select: false` means even a bare findById() omits them; a
    // caller must ask for them explicitly, and only the reveal path ever does.
    phone: { type: String, select: false },
    email: { type: String, select: false, lowercase: true, trim: true },
    payoutDetails: {
      type: new Schema(
        {
          bankAccount: { type: String, required: true },
          ifsc: { type: String, required: true, uppercase: true },
        },
        { _id: false },
      ),
      select: false,
    },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

CreatorProfileSchema.index({ userId: 1 }, { unique: true });
CreatorProfileSchema.index({ tier: 1, categories: 1 });
CreatorProfileSchema.index({ categories: 1, barterOpen: 1, verifiedBadge: 1 });
CreatorProfileSchema.index({ followerCount: -1 });
CreatorProfileSchema.index({ displayName: 'text', bio: 'text' });

export const CreatorProfile = registerModel<CreatorProfileDoc>('CreatorProfile', CreatorProfileSchema);
