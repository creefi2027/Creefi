import mongoose from 'mongoose';
import type { BrandProposal, BrandProposalList, ProposalListInput } from '@creefi/shared-types';
import { CreatorProfile } from '../models/CreatorProfile';
import { Proposal } from '../models/Proposal';
import { resolveContactFor } from './contactVisibility';
import type { Counteroffer } from '../models/Proposal';
import type { CounterofferView } from '@creefi/shared-types';

export const counterofferView = (c: Counteroffer): CounterofferView => ({
  compensationType: c.compensationType,
  ...(c.cashPaise !== undefined ? { cashPaise: c.cashPaise } : {}),
  ...(c.barterDescription !== undefined ? { barterDescription: c.barterDescription } : {}),
  deliverables: c.deliverables,
  deliveryDays: c.deliveryDays,
  message: c.message,
  validUntil: c.validUntil.toISOString(),
  createdAt: c.createdAt.toISOString(),
  ...(c.decision ? { decision: c.decision } : {}),
  ...(c.decidedAt ? { decidedAt: c.decidedAt.toISOString() } : {}),
});

/** The masked creator summary a brand sees on its own proposals. No contact fields. */
const CREATOR_SUMMARY_FIELDS = 'displayName tier followerCount categories verifiedBadge city';

/**
 * A brand's own proposals — CLAUDE.md Section 5.
 *
 * Scoped by brandProfileId, which comes from the verified token. The creator
 * summary is loaded through an explicit allowlist, and contact is resolved per
 * proposal through the one function permitted to do it: it returns null unless
 * that creator granted this brand a reveal (Section 2). Today no route can
 * create a grant, so every value is null — the lookup is here so the answer
 * stays correct the moment Sprint 4 makes grants possible.
 */
export async function listBrandProposals(
  brandId: string,
  input: ProposalListInput,
): Promise<BrandProposalList> {
  const filter: Record<string, unknown> = { brandId };
  if (input.status) filter.status = input.status;

  const skip = (input.page - 1) * input.limit;

  const [docs, total] = await Promise.all([
    Proposal.find(filter).sort({ createdAt: -1 }).skip(skip).limit(input.limit),
    Proposal.countDocuments(filter),
  ]);

  const creatorIds = [...new Set(docs.map((d) => d.creatorId.toString()))];
  // trusted(): these ids come from documents we just read, not from the client,
  // and sanitizeFilter would otherwise rewrite the $in into an equality check.
  const creators = await CreatorProfile.find({
    _id: mongoose.trusted({ $in: creatorIds }),
  }).select(CREATOR_SUMMARY_FIELDS);
  const byId = new Map(creators.map((c) => [c.id as string, c]));

  const proposals: BrandProposal[] = await Promise.all(
    docs.map(async (doc) => {
      const creatorId = doc.creatorId.toString();
      const creator = byId.get(creatorId);
      const contact = await resolveContactFor(creatorId, { role: 'brand', brandProfileId: brandId });

      return {
        id: doc.id,
        creator: {
          id: creatorId,
          displayName: creator?.displayName ?? 'Unknown creator',
          tier: creator?.tier ?? 'nano',
          followerCount: creator?.followerCount ?? 0,
          categories: creator?.categories ?? [],
          verifiedBadge: creator?.verifiedBadge ?? false,
          ...(creator?.city ? { city: creator.city } : {}),
        },
        briefText: doc.briefText,
        status: doc.status,
        creditSpent: doc.creditSpent,
        chargePath: doc.chargePath ?? 'spend',
        ...(doc.expiresAt ? { expiresAt: doc.expiresAt.toISOString() } : {}),
        ...(doc.counteroffer ? { counteroffer: counterofferView(doc.counteroffer) } : {}),
        createdAt: doc.createdAt.toISOString(),
        ...(doc.respondedAt ? { respondedAt: doc.respondedAt.toISOString() } : {}),
        contact,
      };
    }),
  );

  return {
    proposals,
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}
