import mongoose, { type ClientSession, type Types } from 'mongoose';
import { InsufficientCreditsError, NotFoundError } from '../lib/errors';
import { CreditWallet } from '../models/CreditWallet';
import { Proposal } from '../models/Proposal';

export interface SpendResult {
  proposalId: string;
  balanceAfter: number;
}

/**
 * Atomic credit spend — CLAUDE.md Rule 11 and Section 6.3.
 *
 * "A brand must never be able to send two proposals off one credit via a race
 * condition." Two things make that true here:
 *
 *  1. Everything runs in one transaction, so a crash between the deduction and
 *     the Proposal insert rolls back both.
 *  2. The deduction is a single conditional update — findOneAndUpdate with a
 *     `balance: { $gte: 1 }` guard and `$inc: -1`. Section 6.3 illustrates a
 *     read-then-save, which is correct only because a concurrent write would
 *     abort the transaction; the conditional form does not depend on that
 *     retry behaviour at all. Under two simultaneous sends against a
 *     one-credit balance, the loser matches no document and raises
 *     InsufficientCreditsError rather than silently writing a second proposal.
 *
 * The wallet is debited before the Proposal exists, so the ledger entry is
 * back-filled with the proposal id inside the same transaction — that link is
 * what makes every credit traceable in the admin ledger (PRD 7.4).
 */
export async function spendCreditAndCreateProposal(params: {
  brandId: string;
  creatorId: string;
  briefText: string;
}): Promise<SpendResult> {
  const { brandId, creatorId, briefText } = params;

  const session: ClientSession = await mongoose.startSession();
  let result: SpendResult | undefined;

  try {
    await session.withTransaction(async () => {
      /*
       * mongoose.trusted() marks this operator as server-authored. Without it
       * sanitizeFilter (lib/mongooseSettings) rewrites `{ $gte: 1 }` into an
       * equality check — which would strip the very guard that stops a second
       * concurrent send from spending the same credit.
       */
      const wallet = await CreditWallet.findOneAndUpdate(
        { brandId, balance: mongoose.trusted({ $gte: 1 }) },
        { $inc: { balance: -1 } },
        { new: true, session },
      );

      if (!wallet) {
        // Either the wallet is missing or the balance is short. Both are the
        // same answer to the caller, and neither may create a Proposal.
        const exists = await CreditWallet.exists({ brandId }).session(session);
        if (!exists) throw new NotFoundError('No credit wallet for this brand');
        throw new InsufficientCreditsError();
      }

      const [proposal] = await Proposal.create(
        [{ brandId, creatorId, briefText, status: 'sent', creditSpent: 1 }],
        { session },
      );
      if (!proposal) throw new Error('spendCredit: proposal creation returned no document');

      await CreditWallet.updateOne(
        { _id: wallet._id },
        {
          $push: {
            transactions: {
              type: 'spend',
              amount: 1,
              ref: proposal._id as Types.ObjectId,
              createdAt: new Date(),
            },
          },
        },
        { session },
      );

      result = { proposalId: proposal.id, balanceAfter: wallet.balance };
    });
  } finally {
    await session.endSession();
  }

  if (!result) throw new Error('spendCredit: transaction committed without a result');
  return result;
}

/** Credits bought. Kept here so every balance mutation lives in one module. */
export async function creditWallet(
  brandId: string,
  amount: number,
  ref?: Types.ObjectId,
): Promise<number> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new RangeError('creditWallet: amount must be a positive integer');
  }

  const wallet = await CreditWallet.findOneAndUpdate(
    { brandId },
    {
      $inc: { balance: amount },
      $push: {
        transactions: { type: 'purchase', amount, ...(ref ? { ref } : {}), createdAt: new Date() },
      },
    },
    { new: true },
  );

  if (!wallet) throw new NotFoundError('No credit wallet for this brand');
  return wallet.balance;
}
