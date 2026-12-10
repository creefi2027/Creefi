import mongoose from 'mongoose';
import type { CreditTransactionType, PaginationInput } from '@creefi/shared-types';
import { BrandProfile } from '../models/BrandProfile';
import { CreatorProfile } from '../models/CreatorProfile';
import { CreditWallet } from '../models/CreditWallet';
import { PaymentOrder } from '../models/PaymentOrder';
import { Proposal } from '../models/Proposal';

export interface LedgerEntry {
  brandId: string;
  brandName: string;
  type: CreditTransactionType;
  amount: number;
  createdAt: string;
  ref?: string;
  /** What the ref points at, resolved so the row is readable without a lookup. */
  refKind?: 'proposal' | 'payment';
  refDetail?: string;
}

/**
 * The admin credit ledger — CLAUDE.md Section 5, PRD 7.4:
 * "every credit spend traceable to a proposal".
 *
 * Transactions live inside each wallet document, so the ledger is assembled by
 * unwinding them across wallets. Each row's `ref` is then resolved to the thing
 * it points at — a spend to its proposal, a purchase to its payment order — so
 * an operator reading the ledger can see what the credit bought rather than an
 * opaque id.
 */
export async function listCreditLedger(input: PaginationInput) {
  const skip = (input.page - 1) * input.limit;

  const pipeline: mongoose.PipelineStage[] = [
    { $unwind: '$transactions' },
    {
      $project: {
        brandId: 1,
        type: '$transactions.type',
        amount: '$transactions.amount',
        ref: '$transactions.ref',
        createdAt: '$transactions.createdAt',
      },
    },
    { $sort: { createdAt: -1 } },
  ];

  const [rows, countResult] = await Promise.all([
    CreditWallet.aggregate([...pipeline, { $skip: skip }, { $limit: input.limit }]),
    CreditWallet.aggregate([...pipeline, { $count: 'total' }]),
  ]);

  const total = (countResult[0]?.total as number | undefined) ?? 0;

  const brandIds = [...new Set(rows.map((r) => String(r.brandId)))];
  const refIds = rows.filter((r) => r.ref).map((r) => r.ref);

  const [brands, proposals, payments] = await Promise.all([
    BrandProfile.find({ _id: mongoose.trusted({ $in: brandIds }) }).select('companyName'),
    Proposal.find({ _id: mongoose.trusted({ $in: refIds }) }).select('creatorId briefText'),
    PaymentOrder.find({ _id: mongoose.trusted({ $in: refIds }) }).select('kind amountPaise'),
  ]);

  const creatorIds = proposals.map((p) => p.creatorId);
  const creators = await CreatorProfile.find({
    _id: mongoose.trusted({ $in: creatorIds }),
  }).select('displayName');

  const brandById = new Map(brands.map((b) => [b.id as string, b]));
  const proposalById = new Map(proposals.map((p) => [p.id as string, p]));
  const paymentById = new Map(payments.map((p) => [p.id as string, p]));
  const creatorById = new Map(creators.map((c) => [c.id as string, c]));

  const entries: LedgerEntry[] = rows.map((row) => {
    const ref = row.ref ? String(row.ref) : undefined;
    const proposal = ref ? proposalById.get(ref) : undefined;
    const payment = ref ? paymentById.get(ref) : undefined;

    let refKind: LedgerEntry['refKind'];
    let refDetail: string | undefined;

    if (proposal) {
      refKind = 'proposal';
      // The creator's display name only. An admin ledger is not a route to
      // contact details (Section 2), and nothing here loads a gated field.
      refDetail = `Proposal to ${creatorById.get(proposal.creatorId.toString())?.displayName ?? 'unknown creator'}`;
    } else if (payment) {
      refKind = 'payment';
      refDetail = `${payment.kind} · ${payment.amountPaise} paise`;
    }

    return {
      brandId: String(row.brandId),
      brandName: brandById.get(String(row.brandId))?.companyName ?? 'Unknown brand',
      type: row.type,
      amount: row.amount,
      createdAt: new Date(row.createdAt).toISOString(),
      ...(ref ? { ref } : {}),
      ...(refKind ? { refKind } : {}),
      ...(refDetail ? { refDetail } : {}),
    };
  });

  const untraceable = entries.filter((e) => e.type === 'spend' && !e.ref).length;

  return {
    entries,
    page: input.page,
    limit: input.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / input.limit)),
    // Surfaced rather than hidden: PRD 7.4 requires every spend to be traceable,
    // so a non-zero count here is a defect an operator should see.
    untraceableSpends: untraceable,
  };
}
