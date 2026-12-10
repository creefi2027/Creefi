import mongoose from 'mongoose';
import type { PaginationInput } from '@creefi/shared-types';
import { ConflictError, ForbiddenError, NotFoundError } from '../lib/errors';
import { AuditLog } from '../models/AuditLog';
import { CreatorProfile } from '../models/CreatorProfile';
import { Deal } from '../models/Deal';
import { Proposal } from '../models/Proposal';
import { Review } from '../models/Review';
import { VerificationRequest, type VerificationRequestDoc } from '../models/VerificationRequest';

/**
 * Admin audit — CLAUDE.md Section 5: "All admin mutations write an AuditLog
 * entry — no exceptions."
 *
 * Every mutating admin service below takes the acting admin id and records what
 * was done, to what, and when. An admin action with no trail is indistinguishable
 * from a compromise.
 */
async function audit(params: {
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  session?: mongoose.ClientSession;
}): Promise<void> {
  await AuditLog.create(
    [
      {
        adminId: params.adminId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        ...(params.metadata ? { metadata: params.metadata } : {}),
        timestamp: new Date(),
      },
    ],
    params.session ? { session: params.session } : {},
  );
}

/* --------------------------------------------------------- verification ---- */

/** A creator applies for the Pro Creator badge (PRD 6.8). */
export async function applyForVerification(
  creatorProfileId: string,
  kycDocs: string[],
): Promise<VerificationRequestDoc> {
  const pending = await VerificationRequest.findOne({
    creatorId: creatorProfileId,
    status: 'pending',
  });
  if (pending) throw new ConflictError('You already have a verification request under review');

  const profile = await CreatorProfile.findById(creatorProfileId).select('verifiedBadge');
  if (!profile) throw new NotFoundError('Creator profile not found');
  if (profile.verifiedBadge) throw new ConflictError('You are already verified');

  return VerificationRequest.create({ creatorId: creatorProfileId, kycDocs, status: 'pending' });
}

export async function listVerificationQueue(input: PaginationInput) {
  const filter = { status: 'pending' };
  const skip = (input.page - 1) * input.limit;

  // Oldest first: a queue that serves newest first leaves the earliest
  // applicant waiting forever.
  const [docs, total] = await Promise.all([
    // kycDocs is select:false. It is asked back only so the count is truthful —
    // the documents themselves never reach the response below.
    VerificationRequest.find(filter)
      .select('+kycDocs')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(input.limit),
    VerificationRequest.countDocuments(filter),
  ]);

  const creators = await CreatorProfile.find({
    _id: mongoose.trusted({ $in: docs.map((d) => d.creatorId) }),
  }).select('displayName tier followerCount engagementRate categories city');
  const byId = new Map(creators.map((c) => [c.id as string, c]));

  return {
    requests: docs.map((doc) => {
      const creator = byId.get(doc.creatorId.toString());
      return {
        id: doc.id,
        status: doc.status,
        createdAt: doc.createdAt.toISOString(),
        engagementAuditScore: doc.engagementAuditScore,
        creator: {
          id: doc.creatorId.toString(),
          displayName: creator?.displayName ?? 'Unknown creator',
          tier: creator?.tier ?? 'nano',
          followerCount: creator?.followerCount ?? 0,
          engagementRate: creator?.engagementRate ?? 0,
          categories: creator?.categories ?? [],
          ...(creator?.city ? { city: creator.city } : {}),
        },
        // KYC documents are select:false and deliberately not listed here.
        // The queue shows who is waiting, not their identity documents.
        kycDocCount: doc.kycDocs?.length ?? 0,
      };
    }),
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

/**
 * Approve. Flips the request and grants the badge in one transaction — a
 * request marked approved without the badge, or a badge with no approving
 * request, are both states an operator would have to untangle by hand.
 */
export async function decideVerification(params: {
  adminId: string;
  requestId: string;
  approve: boolean;
  engagementAuditScore?: number;
  note?: string;
}): Promise<VerificationRequestDoc> {
  const session = await mongoose.startSession();
  let result: VerificationRequestDoc | undefined;

  try {
    await session.withTransaction(async () => {
      const request = await VerificationRequest.findOneAndUpdate(
        { _id: params.requestId, status: 'pending' },
        {
          $set: {
            status: params.approve ? 'approved' : 'rejected',
            reviewedBy: params.adminId,
            reviewedAt: new Date(),
            ...(params.engagementAuditScore !== undefined
              ? { engagementAuditScore: params.engagementAuditScore }
              : {}),
          },
        },
        { new: true, session },
      );

      if (!request) {
        const known = await VerificationRequest.findById(params.requestId).session(session);
        if (!known) throw new NotFoundError('Verification request not found');
        throw new ConflictError(`This request was already ${known.status}`);
      }

      if (params.approve) {
        await CreatorProfile.updateOne(
          { _id: request.creatorId },
          { $set: { verifiedBadge: true } },
          { session },
        );
      }

      await audit({
        adminId: params.adminId,
        action: params.approve ? 'verification.approve' : 'verification.reject',
        targetType: 'VerificationRequest',
        targetId: request.id,
        metadata: {
          creatorId: request.creatorId.toString(),
          ...(params.engagementAuditScore !== undefined
            ? { engagementAuditScore: params.engagementAuditScore }
            : {}),
          ...(params.note ? { note: params.note } : {}),
        },
        session,
      });

      result = request;
    });
  } finally {
    await session.endSession();
  }

  if (!result) throw new Error('decideVerification: transaction committed without a result');
  return result;
}

/* -------------------------------------------------------------- disputes ---- */

/**
 * Either party on a deal may raise a dispute. Creefi does not judge the work —
 * it freezes the escrow so funds stop moving until an operator looks.
 */
export async function raiseDispute(params: {
  userRole: 'brand' | 'creator';
  brandProfileId?: string;
  creatorProfileId?: string;
  dealId: string;
  reason: string;
}) {
  const deal = await Deal.findById(params.dealId);
  if (!deal) throw new NotFoundError('Deal not found');

  const proposal = await Proposal.findById(deal.proposalId).select('brandId creatorId');
  if (!proposal) throw new NotFoundError('Proposal not found');

  const isParty =
    (params.userRole === 'brand' && proposal.brandId.toString() === params.brandProfileId) ||
    (params.userRole === 'creator' && proposal.creatorId.toString() === params.creatorProfileId);

  if (!isParty) throw new ForbiddenError('You are not a party to this deal');

  if (deal.status === 'released') {
    throw new ConflictError('This deal has already been released');
  }
  if (deal.status === 'disputed') {
    throw new ConflictError('This deal is already under dispute');
  }

  deal.status = 'disputed';
  await deal.save();
  return { deal, reason: params.reason };
}

export async function listDisputes(input: PaginationInput) {
  const filter = { status: 'disputed' };
  const skip = (input.page - 1) * input.limit;

  const [deals, total] = await Promise.all([
    Deal.find(filter).sort({ updatedAt: 1 }).skip(skip).limit(input.limit),
    Deal.countDocuments(filter),
  ]);

  const proposals = await Proposal.find({
    _id: mongoose.trusted({ $in: deals.map((d) => d.proposalId) }),
  }).select('brandId creatorId briefText status');
  const byId = new Map(proposals.map((p) => [p.id as string, p]));

  return {
    disputes: deals.map((deal) => {
      const proposal = byId.get(deal.proposalId.toString());
      return {
        dealId: deal.id,
        amountPaise: deal.amount,
        escrowUsed: deal.escrowUsed,
        status: deal.status,
        raisedAt: deal.updatedAt.toISOString(),
        proposal: proposal
          ? {
              id: proposal.id,
              brandId: proposal.brandId.toString(),
              creatorId: proposal.creatorId.toString(),
              briefText: proposal.briefText,
            }
          : null,
      };
    }),
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}

/**
 * Resolve a dispute. `release` sends the held funds on; `refund` returns the
 * deal to pending so the brand can withdraw. Either way it is logged with the
 * operator's reasoning attached.
 */
export async function resolveDispute(params: {
  adminId: string;
  dealId: string;
  outcome: 'release' | 'refund';
  note: string;
}) {
  const deal = await Deal.findById(params.dealId);
  if (!deal) throw new NotFoundError('Deal not found');
  if (deal.status !== 'disputed') {
    throw new ConflictError(`Only a disputed deal can be resolved — this one is ${deal.status}`);
  }

  deal.status = params.outcome === 'release' ? 'released' : 'pending';
  await deal.save();

  await audit({
    adminId: params.adminId,
    action: `dispute.${params.outcome}`,
    targetType: 'Deal',
    targetId: deal.id,
    metadata: { note: params.note, amountPaise: deal.amount },
  });

  return deal;
}

/* --------------------------------------------------------------- reviews ---- */

/** Post-deal rating — PRD 7.2. One per rater per deal, enforced by index. */
export async function createReview(params: {
  userId: string;
  role: 'brand' | 'creator';
  brandProfileId?: string;
  creatorProfileId?: string;
  dealId: string;
  rating: number;
  text: string;
}) {
  const deal = await Deal.findById(params.dealId);
  if (!deal) throw new NotFoundError('Deal not found');

  // Rating work that has not concluded is rating nothing.
  if (deal.status !== 'released') {
    throw new ConflictError('You can review a deal once it has been released');
  }

  const proposal = await Proposal.findById(deal.proposalId).select('brandId creatorId');
  const isParty =
    (params.role === 'brand' && proposal?.brandId.toString() === params.brandProfileId) ||
    (params.role === 'creator' && proposal?.creatorId.toString() === params.creatorProfileId);

  if (!isParty) throw new ForbiddenError('You are not a party to this deal');

  const existing = await Review.findOne({ dealId: params.dealId, raterId: params.userId });
  if (existing) throw new ConflictError('You have already reviewed this deal');

  return Review.create({
    dealId: params.dealId,
    raterId: params.userId,
    rating: params.rating,
    text: params.text,
  });
}

export { audit as writeAuditLog };

export async function listAuditLog(input: PaginationInput) {
  const skip = (input.page - 1) * input.limit;

  const [entries, total] = await Promise.all([
    AuditLog.find({}).sort({ timestamp: -1 }).skip(skip).limit(input.limit),
    AuditLog.countDocuments({}),
  ]);

  return {
    entries: entries.map((e) => ({
      id: e.id,
      adminId: e.adminId.toString(),
      action: e.action,
      targetType: e.targetType,
      targetId: e.targetId.toString(),
      metadata: e.metadata ?? null,
      timestamp: e.timestamp.toISOString(),
    })),
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
  };
}
