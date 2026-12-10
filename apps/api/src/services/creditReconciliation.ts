import mongoose from 'mongoose';
import { BrandProfile } from '../models/BrandProfile';
import { CreditReservation } from '../models/CreditReservation';
import { CreditWallet } from '../models/CreditWallet';

export interface WalletMismatch {
  brandId: string;
  brandName: string;
  balance: number;
  expectedBalance: number;
  reserved: number;
  expectedReserved: number;
  openReservations: number;
}

export interface ReconciliationReport {
  checkedAt: string;
  walletsChecked: number;
  mismatches: WalletMismatch[];
  ok: boolean;
}

/**
 * Credit ledger reconciliation — ADR-0001/0002, acceptance T15
 * ("invariant reconciliation zero mismatches").
 *
 * Recomputes every wallet from its append-only movements and compares:
 *   balance  == Σpurchase + Σgrant + Σrefund + Σrelease − Σspend − Σreserve
 *   reserved == Σreserve − Σconsume − Σrelease == count(open reservations)
 *
 * Read-only. A mismatch is an alert for a human, never an automatic fix —
 * corrections must be explicit compensating entries (master plan Section 2.4).
 */
async function computeReconciliation(): Promise<ReconciliationReport> {
  const sums = await CreditWallet.aggregate<{
    _id: unknown;
    brandId: unknown;
    balance: number;
    reserved: number;
    byType: { k: string; v: number }[];
  }>([
    { $unwind: { path: '$transactions', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: { wallet: '$_id', type: '$transactions.type' },
        brandId: { $first: '$brandId' },
        balance: { $first: '$balance' },
        reserved: { $first: { $ifNull: ['$reserved', 0] } },
        total: { $sum: { $ifNull: ['$transactions.amount', 0] } },
      },
    },
    {
      $group: {
        _id: '$_id.wallet',
        brandId: { $first: '$brandId' },
        balance: { $first: '$balance' },
        reserved: { $first: '$reserved' },
        byType: { $push: { k: { $ifNull: ['$_id.type', 'none'] }, v: '$total' } },
      },
    },
  ]);

  const open = await CreditReservation.aggregate<{ _id: unknown; units: number }>([
    { $match: { status: 'reserved' } },
    { $group: { _id: '$brandId', units: { $sum: '$units' } } },
  ]);
  const openByBrand = new Map(open.map((o) => [String(o._id), o.units]));

  const mismatches: WalletMismatch[] = [];
  for (const w of sums) {
    const by = Object.fromEntries(w.byType.map((x) => [x.k, x.v])) as Record<string, number>;
    const n = (k: string) => by[k] ?? 0;
    const expectedBalance =
      n('purchase') + n('grant') + n('refund') + n('release') - n('spend') - n('reserve');
    const expectedReserved = n('reserve') - n('consume') - n('release');
    const openReservations = openByBrand.get(String(w.brandId)) ?? 0;

    if (
      w.balance !== expectedBalance ||
      w.reserved !== expectedReserved ||
      w.reserved !== openReservations
    ) {
      mismatches.push({
        brandId: String(w.brandId),
        brandName: '',
        balance: w.balance,
        expectedBalance,
        reserved: w.reserved,
        expectedReserved,
        openReservations,
      });
    }
  }

  if (mismatches.length) {
    const names = await BrandProfile.find({
      _id: mongoose.trusted({ $in: mismatches.map((m) => m.brandId) }),
    }).select('companyName');
    const byId = new Map(names.map((b) => [b.id as string, b.companyName]));
    for (const m of mismatches) m.brandName = byId.get(m.brandId) ?? '';
  }

  return {
    checkedAt: new Date().toISOString(),
    walletsChecked: sums.length,
    mismatches,
    ok: mismatches.length === 0,
  };
}

/**
 * The two aggregates are separate reads, so a send/settle committing between
 * them can look like a mismatch. Re-run once and report only wallets that are
 * wrong both times (finance review #6). A real drift persists; a race does not.
 */
export async function reconcileCredits(): Promise<ReconciliationReport> {
  const first = await computeReconciliation();
  if (first.ok) return first;
  const second = await computeReconciliation();
  const again = new Set(second.mismatches.map((m) => m.brandId));
  const mismatches = second.mismatches.filter((m) =>
    first.mismatches.some((f) => f.brandId === m.brandId) && again.has(m.brandId),
  );
  return { ...second, mismatches, ok: mismatches.length === 0 };
}
