import mongoose from 'mongoose';
import {
  SOCIAL_PLATFORM_LABELS,
  type PublicCreator,
  type ShareableContactField,
  type SocialPlatform,
} from '@creefi/shared-types';
import { ContactReveal } from '../models/ContactReveal';
import { CreatorProfile, PUBLIC_CREATOR_FIELDS, type CreatorProfileDoc } from '../models/CreatorProfile';

/**
 * THE CONFIDENTIALITY RULE — CLAUDE.md Section 2.
 *
 * Every creator-facing response in the product is built here. There is exactly
 * one function that can put a contact field into a payload, and it demands a
 * granted ContactReveal for the specific (creator, brand) pair before it will.
 *
 * The rule this file exists to enforce: contact fields are excluded at the
 * QUERY level. A route never loads a full creator document and deletes keys
 * afterwards — that pattern survives one copy-paste and then leaks.
 */

/** Loads a creator with the gated fields absent from the query itself. */
export function findPublicCreator(creatorId: string) {
  return CreatorProfile.findOne({
    _id: creatorId,
    deletedAt: mongoose.trusted({ $exists: false }),
  }).select(PUBLIC_CREATOR_FIELDS);
}

export function findPublicCreators(filter: Record<string, unknown>) {
  return CreatorProfile.find(filter).select(PUBLIC_CREATOR_FIELDS);
}

/**
 * Resolves what a specific requester may see. Returns null for everyone except
 * a brand holding a granted reveal — anonymous callers, other creators, and
 * admins all get null.
 *
 * Admins are deliberately included in that exclusion: an operations user has no
 * business reading a creator's phone number out of a profile endpoint. Dispute
 * tooling that genuinely needs it must go through its own audited path.
 */
export async function resolveContactFor(
  creatorId: string,
  requester: { role: string; brandProfileId?: string } | undefined,
): Promise<PublicCreator['contact']> {
  if (!requester || requester.role !== 'brand' || !requester.brandProfileId) return null;

  const reveal = await ContactReveal.findOne({
    creatorId,
    brandId: requester.brandProfileId,
    status: 'granted',
  }).select('sharedFields');

  if (!reveal || reveal.sharedFields.length === 0) return null;

  // Only the fields this reveal actually granted are fetched. Asking for
  // ['phone'] must never return an email, so the projection is built from the
  // reveal document rather than from a fixed list.
  const projection = reveal.sharedFields
    .map((f) => (f === 'handle' ? 'socialAccounts.handle socialAccounts.platform' : f))
    .join(' ');

  const revealed = await CreatorProfile.findById(creatorId).select(projection).lean();
  if (!revealed) return null;

  const contact: NonNullable<PublicCreator['contact']> = {};
  for (const field of reveal.sharedFields as ShareableContactField[]) {
    if (field === 'phone' && revealed.phone) contact.phone = revealed.phone;
    if (field === 'email' && revealed.email) contact.email = revealed.email;
    if (field === 'handle') {
      const primary = revealed.socialAccounts?.[0];
      if (primary?.handle) contact.handle = primary.handle;
    }
  }

  return Object.keys(contact).length > 0 ? contact : null;
}

/**
 * The only sanctioned way to turn a creator document into an API response.
 * `contact` is always present and always explicit — a route that forgets to
 * resolve it sends null, which is the safe direction to fail.
 */
export function toPublicCreator(
  doc: CreatorProfileDoc,
  contact: PublicCreator['contact'] = null,
): PublicCreator {
  return {
    id: doc.id,
    displayName: doc.displayName,
    bio: doc.bio,
    categories: doc.categories,
    tier: doc.tier,
    followerCount: doc.followerCount,
    engagementRate: doc.engagementRate,
    barterOpen: doc.barterOpen,
    verifiedBadge: doc.verifiedBadge,
    portfolioUrls: doc.portfolioUrls,
    ...(doc.city ? { city: doc.city } : {}),
    // Platform names only. The handle is a gated field: it is enough to reach
    // a creator off-platform, which is the whole thing the credit gate protects.
    // Stored as a slug, surfaced as a label.
    platforms: (doc.socialAccounts ?? []).map(
      (a) => SOCIAL_PLATFORM_LABELS[a.platform as SocialPlatform] ?? a.platform,
    ),
    contact,
  };
}
