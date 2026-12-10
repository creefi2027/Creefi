import { getPricingConfig, liveWithGst } from './pricingConfig';
import { ConflictError, ForbiddenError, NotFoundError } from '../../lib/errors';
import { Deal, type DealDoc } from '../../models/Deal';
import { Proposal } from '../../models/Proposal';
import { createEscrowCheckout } from './escrowCheckout';

/**
 * Optional escrow — CLAUDE.md Rule 4.
 *
 * Creefi charges a FLAT convenience fee for holding funds. Not a percentage.
 * Rule 4 forbids taking a cut of a completed deal's value, and a percentage fee
 * on `deal.amount` would be exactly that wearing a different name. The fee does
 * not scale with the deal, and routing payment through Creefi is never required
 * — brands and creators are free to settle off-platform, which the model
 * assumes they often will.
 */
export async function escrowQuote(amountPaise: number) {
  const { escrowFeePaise } = await getPricingConfig();
  const fee = await liveWithGst(escrowFeePaise);
  return {
    dealAmountPaise: amountPaise,
    feePaise: escrowFeePaise,
    feeGstPaise: fee.gstPaise,
    // What the brand actually pays: the deal value plus a flat fee plus GST on
    // the fee. GST applies to Creefi's service, not to the creator's fee.
    totalPayablePaise: amountPaise + fee.totalPaise,
  };
}

export async function createEscrowDeal(params: {
  brandId: string;
  proposalId: string;
  amountPaise: number;
}): Promise<{ deal: DealDoc; checkout: Awaited<ReturnType<typeof createEscrowCheckout>> }> {
  const proposal = await Proposal.findById(params.proposalId).select('brandId creatorId status');
  if (!proposal) throw new NotFoundError('Proposal not found');

  if (proposal.brandId.toString() !== params.brandId) {
    throw new ForbiddenError('This proposal is not yours');
  }
  // Escrow is for work that has actually been agreed. A pending proposal has no
  // deal to hold money against.
  if (proposal.status !== 'accepted') {
    throw new ForbiddenError('Escrow is available once the creator has accepted');
  }

  const existing = await Deal.findOne({ proposalId: params.proposalId });
  if (existing && existing.status !== 'pending') {
    throw new ConflictError(`This deal is already ${existing.status}`);
  }

  const quote = await escrowQuote(params.amountPaise);

  const deal =
    existing ??
    (await Deal.create({
      proposalId: params.proposalId,
      amount: params.amountPaise,
      escrowUsed: true,
      status: 'pending',
    }));

  if (existing) {
    existing.amount = params.amountPaise;
    existing.escrowUsed = true;
    await existing.save();
  }

  const checkout = await createEscrowCheckout({
    brandId: params.brandId,
    dealId: deal.id,
    amountPaise: quote.totalPayablePaise,
  });

  return { deal, checkout };
}

/**
 * Release held funds to the creator. Brand-initiated: the platform does not
 * decide when work is done, and a disputed deal is an admin matter (Sprint 6).
 */
export async function releaseEscrow(brandId: string, dealId: string): Promise<DealDoc> {
  const deal = await Deal.findById(dealId);
  if (!deal) throw new NotFoundError('Deal not found');

  const proposal = await Proposal.findById(deal.proposalId).select('brandId');
  if (!proposal || proposal.brandId.toString() !== brandId) {
    throw new ForbiddenError('This deal is not yours');
  }

  if (deal.status !== 'paid') {
    throw new ConflictError(`Only a paid deal can be released — this one is ${deal.status}`);
  }

  deal.status = 'released';
  await deal.save();
  return deal;
}
