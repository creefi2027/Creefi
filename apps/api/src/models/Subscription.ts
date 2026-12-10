import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { SUBSCRIPTION_PLANS, type SubscriptionPlan } from '@creefi/shared-types';

export interface SubscriptionDoc extends Document<Types.ObjectId> {
  brandId: Types.ObjectId;
  plan: SubscriptionPlan;
  monthlyCredits: number;
  renewsAt: Date;
  status: 'active' | 'canceled' | 'past_due';
  razorpaySubscriptionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<SubscriptionDoc>(
  {
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    plan: { type: String, enum: SUBSCRIPTION_PLANS, required: true },
    monthlyCredits: { type: Number, required: true, min: 0 },
    renewsAt: { type: Date, required: true },
    status: { type: String, enum: ['active', 'canceled', 'past_due'], required: true, default: 'active' },
    razorpaySubscriptionId: { type: String },
  },
  { timestamps: true },
);

SubscriptionSchema.index({ brandId: 1 }, { unique: true });
SubscriptionSchema.index({ status: 1, renewsAt: 1 }); // renewal sweep job
SubscriptionSchema.index({ razorpaySubscriptionId: 1 }, { unique: true, sparse: true });

export const Subscription = registerModel<SubscriptionDoc>('Subscription', SubscriptionSchema);
