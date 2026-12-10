import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { SUBSCRIPTION_PLANS } from '@creefi/shared-types';

/**
 * A Razorpay order from creation to fulfilment — CLAUDE.md Section 6.7.
 *
 * This document is the idempotency key. Gateways retry: the same
 * payment.captured event can arrive twice, and crediting a wallet twice for one
 * payment is money invented from nothing. Fulfilment flips status guarded on its
 * current value, so a replay is a no-op.
 */
export interface PaymentOrderDoc extends Document<Types.ObjectId> {
  brandId: Types.ObjectId;
  kind: 'credit-pack' | 'subscription' | 'escrow';
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amountPaise: number;
  currency: 'INR';
  creditsGranted?: number;
  plan?: string;
  dealId?: Types.ObjectId;
  status: 'created' | 'paid' | 'fulfilled' | 'failed';
  fulfilledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentOrderSchema = new Schema<PaymentOrderDoc>(
  {
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    kind: { type: String, enum: ['credit-pack', 'subscription', 'escrow'], required: true },
    razorpayOrderId: { type: String, required: true },
    razorpayPaymentId: { type: String },
    // Integer paise only. A float here would eventually charge someone ₹0.01
    // more or less than the invoice says.
    amountPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'amountPaise must be an integer' },
    },
    currency: { type: String, enum: ['INR'], required: true, default: 'INR' },
    creditsGranted: { type: Number, min: 0 },
    plan: { type: String, enum: SUBSCRIPTION_PLANS },
    dealId: { type: Schema.Types.ObjectId, ref: 'Deal' },
    status: {
      type: String,
      enum: ['created', 'paid', 'fulfilled', 'failed'],
      required: true,
      default: 'created',
    },
    fulfilledAt: { type: Date },
  },
  { timestamps: true },
);

PaymentOrderSchema.index({ razorpayOrderId: 1 }, { unique: true });
PaymentOrderSchema.index({ brandId: 1, createdAt: -1 });
PaymentOrderSchema.index({ status: 1, createdAt: -1 });

export const PaymentOrder = registerModel<PaymentOrderDoc>('PaymentOrder', PaymentOrderSchema);
