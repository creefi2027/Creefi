import mongoose from 'mongoose';
import type {
  CounterofferView,
  PaginationInput,
  ProposalChargePath,
  ProposalStatus,
} from '@creefi/shared-types';
import { counterofferView } from './proposalQueries';
import { ConflictError, ForbiddenError, NotFoundError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { ContactRequest, type ContactRequestDoc } from '../models/ContactRequest';
import { ContactReveal } from '../models/ContactReveal';
import { Proposal } from '../models/Proposal';

/** Brand summary shown to a creator. Brands are not gated — creators need to know who is asking. */
const BRAND_SUMMARY_FIELDS = 'companyName city industryCategory';

export interface InboxItem {
  id: string;
  brand: { id: string; companyName: string; city: string; industryCategory: string };
  briefText: string;
  status: ProposalStatus;
  chargePath: ProposalChargePath;
  expiresAt?: string;
  counteroffer?: CounterofferView;
  createdAt: string;
  respondedAt?: string;
  /** Whether this creator has already released contact on this thread. */
  contactShared: boolean;
  sharedFields: string[];
  revealId?: string;
}

export async function listCreatorInbox(
  creatorProfileId: string,
  input: PaginationInput & { status?: string },
) {
  const filter: Record<string, unknown> = { creatorId: creatorProfileId };
  if (input.status) filter.status = input.status;

  const skip = (input.page - 1) * input.limit;

  const [docs, total] = await Promise.all([
    Proposal.find(filter).sort({ createdAt: -1 }).skip(skip).limit(input.limit),
    Proposal.countDocuments(filter),
  ]);

  const brandIds = [...new Set(docs.map((d) => d.brandId.toString()))];
  const [brands, reveals] = await Promise.all([
    BrandProfile.find({ _id: mongoose.trusted({ $in: brandIds }) }).select(BRAND_SUMMARY_FIELDS),
    ContactReveal.find({
      proposalId: mongoose.trusted({ $in: docs.map((d) => d._id) }),
    }).select('proposalId sharedFields status'),
  ]);

  const brandById = new Map(brands.map((b) => [b.id as string, b]));
  const revealByProposal = new Map(reveals.map((r) => [r.proposalId?.toString(), r]));

  const items: InboxItem[] = docs.map((doc) => {
    const brand = brandById.get(doc.brandId.toString());
    const reveal = revealByProposal.get(doc.id);
    const granted = reveal?.status === 'granted';

    return {
      id: doc.id,
      brand: {
        id: doc.brandId.toString(),
        companyName: brand?.companyName ?? 'Unknown brand',
        city: brand?.city ?? '',
        industryCategory: brand?.industryCategory ?? '',
      },
      briefText: doc.briefText,
      status: doc.status,
      chargePath: doc.chargePath ?? 'spend',
      ...(doc.expiresAt ? { expiresAt: doc.expiresAt.toISOString() } : {}),
      ...(doc.counteroffer ? { counteroffer: counterofferView(doc.counteroffer) } : {}),
      createdAt: doc.createdAt.toISOString(),
      ...(doc.respondedAt ? { respondedAt: doc.respondedAt.toISOString() } : {}),
      contactShared: granted,
      sharedFields: granted ? reveal!.sharedFields : [],
      ...(reveal ? { revealId: reveal.id } : {}),
    };
  });

  return {
    proposals: items,
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

/**
 * Creator reaches outward to a brand — PRD 6.5(b), CLAUDE.md Section 6.5.
 *
 * This unlocks the thread's chat and nothing else. No ContactReveal is created:
 * starting a conversation is not handing over a phone number, and auto-share
 * deliberately does not apply to this path (Section 6.4).
 */
export async function createContactRequest(
  creatorProfileId: string,
  brandId: string,
  messageText: string,
): Promise<ContactRequestDoc> {
  const brand = await BrandProfile.findById(brandId).select('_id openToCreatorOutreach deletedAt');
  // Mutual opt-in (D03): a brand that has not opened its door is reported as
  // missing, so the directory of brands cannot be probed by id.
  if (!brand || brand.deletedAt || !brand.openToCreatorOutreach) {
    throw new NotFoundError('Brand not found');
  }

  const existing = await ContactRequest.findOne({ creatorId: creatorProfileId, brandId });

  if (existing) {
    if (existing.status === 'open') {
      throw new ConflictError('You already have an open request with this brand');
    }
    // A brand's "no" stands: reopening it would let one creator knock forever.
    if (existing.status === 'declined') {
      throw new ConflictError('This brand passed on your earlier request');
    }
    // One document per pair (unique index). Reaching out again after a
    // withdrawal reopens the same thread rather than stacking duplicates.
    existing.status = 'open';
    existing.messageText = messageText;
    await existing.save();
    return existing;
  }

  return ContactRequest.create({ creatorId: creatorProfileId, brandId, messageText });
}

/** Withdrawing re-locks the thread: an unlocked chat is a live invitation. */
export async function withdrawContactRequest(
  creatorProfileId: string,
  requestId: string,
): Promise<ContactRequestDoc> {
  const request = await ContactRequest.findById(requestId);
  if (!request) throw new NotFoundError('Contact request not found');

  if (request.creatorId.toString() !== creatorProfileId) {
    throw new ForbiddenError('This request is not yours');
  }

  request.status = 'withdrawn';
  await request.save();
  return request;
}

/** Inbound outward-requests, for the brand side. */
export async function listBrandContactRequests(brandId: string) {
  const docs = await ContactRequest.find({ brandId, status: 'open' }).sort({ createdAt: -1 });

  const creatorIds = docs.map((d) => d.creatorId);
  const { CreatorProfile } = await import('../models/CreatorProfile');
  const creators = await CreatorProfile.find({ _id: mongoose.trusted({ $in: creatorIds }) }).select(
    'displayName tier followerCount categories verifiedBadge city',
  );
  const byId = new Map(creators.map((c) => [c.id as string, c]));

  return {
    requests: docs.map((doc) => {
      const creator = byId.get(doc.creatorId.toString());
      return {
        id: doc.id,
        messageText: doc.messageText,
        createdAt: doc.createdAt.toISOString(),
        creator: {
          id: doc.creatorId.toString(),
          displayName: creator?.displayName ?? 'Unknown creator',
          tier: creator?.tier ?? 'nano',
          followerCount: creator?.followerCount ?? 0,
          categories: creator?.categories ?? [],
          verifiedBadge: creator?.verifiedBadge ?? false,
          ...(creator?.city ? { city: creator.city } : {}),
        },
      };
    }),
    total: docs.length,
  };
}
