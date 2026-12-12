import mongoose from 'mongoose';
import type { SubscriptionPlan } from '@creefi/shared-types';
import { ConflictError, NotFoundError, ValidationError } from '../../lib/errors';
import { CreditWallet } from '../../models/CreditWallet';
import { Deal } from '../../models/Deal';
import { PaymentOrder, type PaymentOrderDoc } from '../../models/PaymentOrder';
import { Subscription } from '../../models/Subscription';
import { getGateway } from './gateway';
import { findLivePack, findLivePlan, liveWithGst } from './pricingConfig';
import { issueInvoice } from './invoicing';

export interface CheckoutSession {
  paymentOrderId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: 'INR';
  /** Safe to expose — the key id is public; the secret never leaves the server. */
  keyId: string;
}

async function openOrder(params: {
  brandId: string;
  kind: PaymentOrderDoc['kind'];
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
  creditsGranted?: number;
  plan?: SubscriptionPlan;
  dealId?: string;
}): Promise<CheckoutSession> {
  const gatewayOrder = await getGateway().createOrder({
    amountPaise: params.amountPaise,
    receipt: params.receipt,
    notes: params.notes,
  });

  const order = await PaymentOrder.create({
    brandId: params.brandId,
    kind: params.kind,
    razorpayOrderId: gatewayOrder.id,
    amountPaise: params.amountPaise,
    currency: 'INR',
    status: 'created',
    ...(params.creditsGranted !== undefined ? { creditsGranted: params.creditsGranted } : {}),
    ...(params.plan ? { plan: params.plan } : {}),
    ...(params.dealId ? { dealId: params.dealId } : {}),
  });

  const { env } = await import('../../config/env');

  return {
    paymentOrderId: order.id,
    razorpayOrderId: gatewayOrder.id,
    amountPaise: params.amountPaise,
    currency: 'INR',
    keyId: env().RAZORPAY_KEY_ID,
  };
}

/**
 * Credit pack checkout.
 *
 * The price comes from the server-side catalogue, never from the request — a
 * client-supplied amount is a client-chosen price (Section 6.7).
 */
export async function createCreditPackOrder(
  brandId: string,
  packId: string,
): Promise<CheckoutSession> {
  // Live catalogue, not the compiled-in constants — an admin price change must
  // take effect on the next checkout, not the next deploy.
  const pack = await findLivePack(packId);
  if (!pack) throw new ValidationError([{ field: 'packId', message: 'unknown credit pack' }]);

  const { totalPaise } = await liveWithGst(pack.pricePaise);

  return openOrder({
    brandId,
    kind: 'credit-pack',
    amountPaise: totalPaise,
    receipt: `credits-${packId}-${Date.now()}`,
    notes: { packId, credits: String(pack.credits), brandId },
    creditsGranted: pack.credits,
  });
}

export async function createSubscriptionOrder(
  brandId: string,
  plan: SubscriptionPlan,
): Promise<CheckoutSession> {
  const definition = await findLivePlan(plan);
  if (!definition) throw new ValidationError([{ field: 'plan', message: 'unknown plan' }]);

  const existing = await Subscription.findOne({ brandId, status: 'active' });
  // A plan whose month has run out is renewable even before the sweep marks it.
  if (existing && existing.plan === plan && existing.renewsAt.getTime() > Date.now()) {
    throw new ConflictError('You are already on that plan');
  }

  const { totalPaise } = await liveWithGst(definition.monthlyPricePaise);

  return openOrder({
    brandId,
    kind: 'subscription',
    amountPaise: totalPaise,
    receipt: `sub-${plan}-${Date.now()}`,
    notes: { plan, brandId },
    plan,
  });
}

export interface FulfilResult {
  order: PaymentOrderDoc;
  alreadyFulfilled: boolean;
  creditsAdded: number;
  invoiceNumber?: string;
}

/**
 * Fulfil a paid order — CLAUDE.md Section 6.7, rule 2.
 *
 * Idempotent by construction. The status flip is a conditional update guarded on
 * `status: { $in: ['created', 'paid'] }`, so a replayed webhook matches nothing
 * and returns `alreadyFulfilled` rather than crediting the wallet a second time.
 * Everything downstream of the flip runs inside the same transaction.
 *
 * The caller is responsible for having verified the signature first. This
 * function assumes the money is real.
 */
export async function fulfilPayment(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
}): Promise<FulfilResult> {
  const session = await mongoose.startSession();
  let result: FulfilResult | undefined;

  try {
    await session.withTransaction(async () => {
      const order = await PaymentOrder.findOneAndUpdate(
        {
          razorpayOrderId: params.razorpayOrderId,
          // 'failed' is included on purpose (R07 gap G1): payment.failed is
          // per attempt, and Razorpay lets the customer retry on the same
          // order. A verified capture after a failed attempt is a real
          // payment and must be fulfilled — exactly once, by this guard.
          status: mongoose.trusted({ $in: ['created', 'paid', 'failed'] }),
        },
        {
          $set: {
            status: 'fulfilled',
            razorpayPaymentId: params.razorpayPaymentId,
            fulfilledAt: new Date(),
          },
        },
        { new: true, session },
      );

      if (!order) {
        // Either unknown, or already fulfilled by an earlier delivery of the
        // same event. Both are a no-op; only the second is expected.
        const known = await PaymentOrder.findOne({
          razorpayOrderId: params.razorpayOrderId,
        }).session(session);
        if (!known) throw new NotFoundError('Unknown payment order');

        result = { order: known, alreadyFulfilled: true, creditsAdded: 0 };
        return;
      }

      let creditsAdded = 0;

      if (order.kind === 'credit-pack' && order.creditsGranted) {
        await CreditWallet.updateOne(
          { brandId: order.brandId },
          {
            $inc: { balance: order.creditsGranted },
            $push: {
              transactions: {
                type: 'purchase',
                amount: order.creditsGranted,
                ref: order._id,
                createdAt: new Date(),
              },
            },
          },
          { session },
        );
        creditsAdded = order.creditsGranted;
      }

      if (order.kind === 'subscription' && order.plan) {
        const definition = await findLivePlan(order.plan);
        const monthlyCredits = definition?.monthlyCredits ?? 0;
        const renewsAt = new Date();
        renewsAt.setMonth(renewsAt.getMonth() + 1);

        await Subscription.findOneAndUpdate(
          { brandId: order.brandId },
          {
            $set: {
              plan: order.plan,
              monthlyCredits,
              renewsAt,
              status: 'active',
            },
          },
          { upsert: true, session },
        );

        // The first month's credits land immediately; the renewal job tops up
        // on each cycle.
        await CreditWallet.updateOne(
          { brandId: order.brandId },
          {
            $inc: { balance: monthlyCredits },
            $push: {
              transactions: {
                type: 'purchase',
                amount: monthlyCredits,
                ref: order._id,
                createdAt: new Date(),
              },
            },
          },
          { session },
        );
        creditsAdded = monthlyCredits;
      }

      if (order.kind === 'escrow' && order.dealId) {
        await Deal.updateOne({ _id: order.dealId }, { $set: { status: 'paid' } }, { session });
      }

      const invoice = await issueInvoice(order, session);

      result = {
        order,
        alreadyFulfilled: false,
        creditsAdded,
        invoiceNumber: invoice.invoiceNumber,
      };
    });
  } finally {
    await session.endSession();
  }

  if (!result) throw new Error('fulfilPayment: transaction committed without a result');
  return result;
}

export async function listPaymentOrders(brandId: string) {
  return PaymentOrder.find({ brandId }).sort({ createdAt: -1 }).limit(50);
}
