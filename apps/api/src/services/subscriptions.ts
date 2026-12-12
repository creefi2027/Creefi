import mongoose from 'mongoose';
import { Subscription } from '../models/Subscription';

/**
 * Subscription lifecycle without a recurring mandate.
 *
 * A plan is bought one month at a time through an ordinary Razorpay order
 * (purchases.ts). Nothing charges a brand automatically, so at `renewsAt` the
 * plan lapses to 'past_due' — renewal is the brand choosing to pay again. The
 * sweep runs in the expiry worker; the read path applies the same rule so a
 * brand never sees an 'active' plan that has already run out.
 */
export async function lapseDueSubscriptions(now = new Date()): Promise<number> {
  const res = await Subscription.updateMany(
    { status: 'active', renewsAt: mongoose.trusted({ $lte: now }) },
    { $set: { status: 'past_due' } },
  );
  return res.modifiedCount;
}

export interface SubscriptionView {
  plan: string;
  status: 'active' | 'canceled' | 'past_due';
  monthlyCredits: number;
  renewsAt: string;
}

export async function currentSubscription(brandId: string): Promise<SubscriptionView | null> {
  const sub = await Subscription.findOne({ brandId });
  if (!sub) return null;

  if (sub.status === 'active' && sub.renewsAt.getTime() <= Date.now()) {
    await Subscription.updateOne({ _id: sub._id, status: 'active' }, { $set: { status: 'past_due' } });
    sub.status = 'past_due';
  }

  return {
    plan: sub.plan,
    status: sub.status,
    monthlyCredits: sub.monthlyCredits,
    renewsAt: sub.renewsAt.toISOString(),
  };
}
