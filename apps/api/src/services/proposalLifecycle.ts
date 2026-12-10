import crypto from 'node:crypto';
import mongoose, { type ClientSession } from 'mongoose';
import type { CounterofferInput, ProposalChargePath, ProposalStatus } from '@creefi/shared-types';
import { features } from '../config/features';
import {
  ConflictError,
  DuplicatePendingError,
  FeatureDisabledError,
  IdempotencyConflictError,
  InsufficientCreditsError,
  NotFoundError,
  RequestExpiredError,
} from '../lib/errors';
import { CreditReservation, type SettleReason } from '../models/CreditReservation';
import { CreditWallet } from '../models/CreditWallet';
import { Proposal, type ProposalDoc } from '../models/Proposal';
import { maybeAutoShareOnAccept } from './contactReveal';

/**
 * Protected-credit proposal lifecycle — ADR-0002, master plan Section 2.3.
 *
 *   send            → reserve 1 credit (or free, if already connected)
 *   accept/counter  → consume the reservation, unlock chat
 *   decline/withdraw/expire/cancel → release the reservation
 *
 * Every transition is one transaction. Each step guards on the state it
 * expects (proposal `status: 'sent'`, reservation `status: 'reserved'`,
 * wallet `reserved >= 1`), so of two racing transitions exactly one wins and
 * the other matches nothing. Deadlines compare against the database clock
 * ($$NOW), never the API server's, so "any accept after deadline fails even if
 * the worker is late" holds even with clock skew.
 *
 * All guards built from server-side values are wrapped in mongoose.trusted():
 * sanitizeFilter (lib/mongooseSettings) would otherwise strip the operators.
 */

const t = mongoose.trusted;

/** Proposal still open: no deadline (V1 legacy) or deadline in the future, by DB time. */
const NOT_EXPIRED = t({
  $or: [{ $eq: [{ $type: '$expiresAt' }, 'missing'] }, { $gt: ['$expiresAt', '$$NOW'] }],
});
const IS_EXPIRED = t({
  $and: [{ $ne: [{ $type: '$expiresAt' }, 'missing'] }, { $lte: ['$expiresAt', '$$NOW'] }],
});

async function inTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  let out: T | undefined;
  let done = false;
  try {
    await session.withTransaction(async () => {
      out = await fn(session);
      done = true;
    });
  } finally {
    await session.endSession();
  }
  if (!done) throw new Error('transaction committed without a result');
  return out as T;
}

const ms = (hours: number) => hours * 60 * 60 * 1000;

/* ------------------------------------------------------------------ send ---- */

export interface SendInput {
  brandId: string;
  creatorId: string;
  briefText: string;
  idempotencyKey: string;
}

export interface SendResult {
  proposalId: string;
  /** 'sent' for a fresh send; a replay reports the proposal's current status. */
  status: ProposalStatus;
  chargePath: ProposalChargePath;
  expiresAt: string;
  balance: number;
  reserved: number;
  /** True when this call replayed an earlier identical request. */
  replayed: boolean;
}

const requestHash = (i: SendInput) =>
  crypto
    .createHash('sha256')
    .update(JSON.stringify({ creatorId: i.creatorId, briefText: i.briefText }))
    .digest('hex');

async function walletView(brandId: string, session?: ClientSession) {
  const q = CreditWallet.findOne({ brandId }).select('balance reserved');
  if (session) q.session(session);
  const w = await q;
  return { balance: w?.balance ?? 0, reserved: w?.reserved ?? 0 };
}

async function replayOrConflict(input: SendInput, hash: string): Promise<SendResult | null> {
  const existing = await Proposal.findOne({
    brandId: input.brandId,
    idempotencyKey: input.idempotencyKey,
  });
  if (!existing) return null;
  if (existing.requestHash !== hash) throw new IdempotencyConflictError();
  const wallet = await walletView(input.brandId);
  return {
    proposalId: existing.id,
    status: existing.status,
    chargePath: existing.chargePath,
    expiresAt: (existing.expiresAt ?? existing.createdAt).toISOString(),
    ...wallet,
    replayed: true,
  };
}

const isDuplicateKey = (err: unknown) =>
  typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000;

/**
 * Send a protected request. Idempotent per (brand, Idempotency-Key): the same
 * key with the same payload returns the original result and moves no credit;
 * the same key with a different payload is a 409 (acceptance T15).
 */
export async function sendProtectedProposal(input: SendInput): Promise<SendResult> {
  if (!features().protectedCredits) throw new FeatureDisabledError('Protected credits');

  const hash = requestHash(input);
  const replay = await replayOrConflict(input, hash);
  if (replay) return replay;

  const windowMs = ms(features().responseWindowHours);

  try {
    return await inTransaction(async (session) => {
      // A request past its DB-time deadline but not yet swept is not "pending":
      // expire it (releasing its credit) here instead of blocking the brand.
      const lapsed = await Proposal.findOneAndUpdate(
        {
          brandId: input.brandId,
          creatorId: input.creatorId,
          status: 'sent',
          $expr: IS_EXPIRED,
        },
        [{ $set: { status: 'expired', respondedAt: '$$NOW' } }],
        { new: true, session },
      );
      if (lapsed) await settleReservation(lapsed, 'release', 'expired', session);

      const pending = await Proposal.exists({
        brandId: input.brandId,
        creatorId: input.creatorId,
        status: 'sent',
      }).session(session);
      if (pending) throw new DuplicatePendingError();

      // V2 Section 2.2: an existing connection makes repeat requests free.
      const connected = await Proposal.exists({
        brandId: input.brandId,
        creatorId: input.creatorId,
        status: 'accepted',
      }).session(session);
      const chargePath: ProposalChargePath = connected ? 'free' : 'reserve';

      if (chargePath === 'reserve') {
        const wallet = await CreditWallet.findOneAndUpdate(
          { brandId: input.brandId, balance: t({ $gte: 1 }) },
          { $inc: { balance: -1, reserved: 1 } },
          { new: true, session },
        );
        if (!wallet) {
          const exists = await CreditWallet.exists({ brandId: input.brandId }).session(session);
          if (!exists) throw new NotFoundError('No credit wallet for this brand');
          throw new InsufficientCreditsError();
        }
      }

      const [created] = await Proposal.create(
        [
          {
            brandId: input.brandId,
            creatorId: input.creatorId,
            briefText: input.briefText,
            status: 'sent',
            creditSpent: 0,
            chargePath,
            // Placeholder overwritten with DB time immediately below.
            expiresAt: new Date(Date.now() + windowMs),
            idempotencyKey: input.idempotencyKey,
            requestHash: hash,
          },
        ],
        { session },
      );
      if (!created) throw new Error('send: proposal creation returned no document');

      // Deadline in database time (V2: "expires_at = DB now + 72h").
      const proposal = await Proposal.findOneAndUpdate(
        { _id: created._id },
        [{ $set: { expiresAt: { $add: ['$$NOW', windowMs] } } }],
        { new: true, session },
      );
      if (!proposal?.expiresAt) throw new Error('send: could not set expiry');

      if (chargePath === 'reserve') {
        await CreditReservation.create(
          [{ brandId: input.brandId, proposalId: proposal._id, units: 1, status: 'reserved' }],
          { session },
        );
        await CreditWallet.updateOne(
          { brandId: input.brandId },
          {
            $push: {
              transactions: { type: 'reserve', amount: 1, ref: proposal._id, createdAt: new Date() },
            },
          },
          { session },
        );
      }

      const wallet = await walletView(input.brandId, session);
      return {
        proposalId: proposal.id,
        status: 'sent' as const,
        chargePath,
        expiresAt: proposal.expiresAt.toISOString(),
        ...wallet,
        replayed: false,
      };
    });
  } catch (err) {
    // Two identical requests raced past the replay check: the unique
    // (brandId, idempotencyKey) index let exactly one commit. Answer the loser
    // with the winner's result. The pending-pair index can also fire here.
    //
    // The loser may also surface as DuplicatePendingError: withTransaction
    // retries it after a write conflict, and on retry it sees the winner's
    // pending proposal. Either way, the idempotency key decides first.
    if (isDuplicateKey(err) || err instanceof DuplicatePendingError) {
      const replayAfterRace = await replayOrConflict(input, hash);
      if (replayAfterRace) return replayAfterRace;
      throw new DuplicatePendingError();
    }
    throw err;
  }
}

/* ------------------------------------------------------------ settlement ---- */

/** Consume or release this proposal's reservation, if it has one. Exactly once. */
async function settleReservation(
  proposal: ProposalDoc,
  outcome: 'consume' | 'release',
  reason: SettleReason,
  session: ClientSession,
): Promise<boolean> {
  const reservation = await CreditReservation.findOneAndUpdate(
    { proposalId: proposal._id, status: 'reserved' },
    {
      $set: {
        status: outcome === 'consume' ? 'consumed' : 'released',
        settleReason: reason,
        settledAt: new Date(),
      },
    },
    { new: true, session },
  );
  if (!reservation) return false; // free / V1 proposal, or already settled

  const inc =
    outcome === 'consume'
      ? { reserved: -reservation.units }
      : { reserved: -reservation.units, balance: reservation.units };

  const res = await CreditWallet.updateOne(
    { brandId: reservation.brandId, reserved: t({ $gte: reservation.units }) },
    {
      $inc: inc,
      $push: {
        transactions: {
          type: outcome,
          amount: reservation.units,
          ref: proposal._id,
          createdAt: new Date(),
        },
      },
    },
    { session },
  );
  // A reservation without matching reserved credit is a broken invariant —
  // abort the whole transaction rather than drive `reserved` negative.
  if (res.modifiedCount !== 1) {
    throw new Error(`ledger invariant broken: wallet reserved < ${reservation.units}`);
  }

  if (outcome === 'consume') {
    await Proposal.updateOne(
      { _id: proposal._id },
      { $set: { creditSpent: reservation.units } },
      { session },
    );
  }
  return true;
}

/** Works out why a guarded update matched nothing, for a precise error. */
async function explainMiss(
  proposalId: string,
  owner: { creatorId?: string; brandId?: string },
): Promise<never> {
  const p = await Proposal.findById(proposalId).select('status creatorId brandId expiresAt');
  if (!p) throw new NotFoundError('Proposal not found');
  // Someone else's proposal is reported as missing, not forbidden, so ids
  // cannot be probed for existence (V2 Section 10).
  if (owner.creatorId && p.creatorId.toString() !== owner.creatorId) {
    throw new NotFoundError('Proposal not found');
  }
  if (owner.brandId && p.brandId.toString() !== owner.brandId) {
    throw new NotFoundError('Proposal not found');
  }
  if (p.status === 'sent') throw new RequestExpiredError();
  if (p.status === 'expired') throw new RequestExpiredError();
  throw new ConflictError(`This proposal was already ${p.status}`);
}

/* ---------------------------------------------------------- creator side ---- */

export interface AcceptResult {
  proposal: ProposalDoc;
  autoShared: boolean;
  sharedFields: string[];
  creditConsumed: boolean;
}

/**
 * Accept. Valid for V1 proposals (no deadline) and protected ones (deadline in
 * DB time). Consumes the reservation if there is one. Auto-share runs only when
 * FEATURE_AUTO_SHARE is on (V1 default; V2 proposes off — D07).
 */
export async function acceptProposal(
  proposalId: string,
  creatorProfileId: string,
): Promise<AcceptResult> {
  const result = await inTransaction(async (session) => {
    const proposal = await Proposal.findOneAndUpdate(
      { _id: proposalId, creatorId: creatorProfileId, status: 'sent', $expr: NOT_EXPIRED },
      [{ $set: { status: 'accepted', respondedAt: '$$NOW' } }],
      { new: true, session },
    );
    if (!proposal) return null;

    const creditConsumed = await settleReservation(proposal, 'consume', 'accepted', session);

    const reveal = features().autoShare
      ? await maybeAutoShareOnAccept({
          creatorProfileId,
          brandId: proposal.brandId.toString(),
          proposalId: proposal.id,
          session,
        })
      : null;

    return {
      proposal,
      autoShared: reveal !== null,
      sharedFields: reveal?.sharedFields ?? [],
      creditConsumed,
    };
  });
  if (!result) return explainMiss(proposalId, { creatorId: creatorProfileId });
  return result;
}

/**
 * Structured counteroffer — connects the thread and consumes the credit, like
 * accept (V2 Section 2.3). Never auto-shares contact: sharing stays a separate
 * explicit act.
 */
export async function counterProposal(
  proposalId: string,
  creatorProfileId: string,
  offer: CounterofferInput,
): Promise<{ proposal: ProposalDoc; creditConsumed: boolean }> {
  if (!features().protectedCredits) throw new FeatureDisabledError('Counteroffers');

  const validMs = ms(offer.validDays * 24);
  const result = await inTransaction(async (session) => {
    const proposal = await Proposal.findOneAndUpdate(
      { _id: proposalId, creatorId: creatorProfileId, status: 'sent', $expr: NOT_EXPIRED },
      [
        {
          $set: {
            status: 'accepted',
            respondedAt: '$$NOW',
            counteroffer: {
              compensationType: { $literal: offer.compensationType },
              ...(offer.cashPaise !== undefined ? { cashPaise: offer.cashPaise } : {}),
              // $literal: user text inside a pipeline would otherwise be read as
              // an expression — "$500 upfront" would become a field path.
              ...(offer.barterDescription !== undefined
                ? { barterDescription: { $literal: offer.barterDescription } }
                : {}),
              deliverables: { $literal: offer.deliverables },
              deliveryDays: offer.deliveryDays,
              message: { $literal: offer.message },
              validUntil: { $add: ['$$NOW', validMs] },
              createdAt: '$$NOW',
            },
          },
        },
      ],
      { new: true, session },
    );
    if (!proposal) return null;
    const creditConsumed = await settleReservation(proposal, 'consume', 'countered', session);
    return { proposal, creditConsumed };
  });
  if (!result) return explainMiss(proposalId, { creatorId: creatorProfileId });
  return result;
}

/** Decline. Under protected credits the brand's credit is returned. */
export async function declineProposal(
  proposalId: string,
  creatorProfileId: string,
): Promise<{ proposal: ProposalDoc; creditReleased: boolean }> {
  const result = await inTransaction(async (session) => {
    const proposal = await Proposal.findOneAndUpdate(
      { _id: proposalId, creatorId: creatorProfileId, status: 'sent' },
      [{ $set: { status: 'declined', respondedAt: '$$NOW' } }],
      { new: true, session },
    );
    if (!proposal) return null;
    const creditReleased = await settleReservation(proposal, 'release', 'declined', session);
    return { proposal, creditReleased };
  });
  if (!result) return explainMiss(proposalId, { creatorId: creatorProfileId });
  return result;
}

/* ------------------------------------------------------------ brand side ---- */

/** Brand withdraws a pending request; reserved credit returns. */
export async function withdrawProposal(
  proposalId: string,
  brandId: string,
): Promise<{ proposal: ProposalDoc; creditReleased: boolean }> {
  // Not gated on the flag: if protected credits are switched off (rollback),
  // brands must still be able to free credits reserved before the switch.
  // V1 charge-on-send proposals are never withdrawable — that credit is spent.
  const result = await inTransaction(async (session) => {
    const proposal = await Proposal.findOneAndUpdate(
      { _id: proposalId, brandId, status: 'sent', chargePath: t({ $in: ['reserve', 'free'] }) },
      [{ $set: { status: 'withdrawn', respondedAt: '$$NOW' } }],
      { new: true, session },
    );
    if (!proposal) return null;
    const creditReleased = await settleReservation(proposal, 'release', 'withdrawn', session);
    return { proposal, creditReleased };
  });
  if (!result) {
    const p = await Proposal.findById(proposalId).select('brandId status chargePath');
    // Another brand's proposal is reported as missing, not forbidden, so ids
    // can't be probed for existence (V2 Section 10).
    if (!p || p.brandId.toString() !== brandId) throw new NotFoundError('Proposal not found');
    if (p.status === 'sent' && p.chargePath === 'spend') {
      throw new ConflictError(
        'This proposal was charged on send under the previous terms and cannot be withdrawn.',
      );
    }
    throw new ConflictError(`This proposal was already ${p.status}`);
  }
  return result;
}

/* ------------------------------------------------------------ expiry job ---- */

/**
 * Expire pending requests whose deadline has passed (by DB time) and release
 * their credit. Each proposal settles in its own transaction, guarded on
 * status, so a concurrent accept or withdraw wins cleanly and the job simply
 * skips it. Safe to run on any number of instances.
 */
export async function expireDueProposals(
  batchSize = 100,
): Promise<{ expired: number; failed: number; scanned: number }> {
  // Plain range on expiresAt so the (status, expiresAt) index is used; the
  // authoritative DB-time check is repeated inside each transaction.
  const due = await Proposal.find({
    status: 'sent',
    expiresAt: t({ $lte: new Date() }),
    $expr: IS_EXPIRED,
  })
    .sort({ expiresAt: 1 })
    .select('_id')
    .limit(batchSize);

  let expired = 0;
  let failed = 0;
  for (const { _id } of due) {
    try {
      const done = await inTransaction(async (session) => {
        const proposal = await Proposal.findOneAndUpdate(
          { _id, status: 'sent', $expr: IS_EXPIRED },
          [{ $set: { status: 'expired', respondedAt: '$$NOW' } }],
          { new: true, session },
        );
        if (!proposal) return false;
        await settleReservation(proposal, 'release', 'expired', session);
        return true;
      });
      if (done) expired += 1;
    } catch (err) {
      // One bad row must not stall the sweep for everyone (finance review #1).
      failed += 1;
      // eslint-disable-next-line no-console -- operator signal; needs a human
      console.error(`[expiry] proposal ${String(_id)} could not be expired:`, err);
    }
  }
  return { expired, failed, scanned: due.length };
}
