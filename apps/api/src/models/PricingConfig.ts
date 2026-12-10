import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { SUBSCRIPTION_PLANS } from '@creefi/shared-types';

/**
 * Admin-editable pricing — CLAUDE.md Section 5 (`PATCH /api/admin/pricing`).
 *
 * A singleton, like BoostConfig. Prices cannot live in code once an admin is
 * allowed to change them: a constant would silently outrank whatever the admin
 * set, and the difference would only surface as a wrong charge.
 *
 * Every amount is integer paise (Section 6.7).
 */
export interface PricingConfigDoc extends Document<Types.ObjectId> {
  key: 'singleton';
  creditPacks: Array<{ id: string; name: string; credits: number; pricePaise: number; popular?: boolean }>;
  plans: Array<{ plan: string; monthlyCredits: number; monthlyPricePaise: number }>;
  escrowFeePaise: number;
  gstRatePercent: number;
  updatedAt: Date;
}

const integerPaise = {
  type: Number,
  required: true,
  min: 0,
  validate: { validator: Number.isInteger, message: 'amounts must be integer paise' },
};

const PricingConfigSchema = new Schema<PricingConfigDoc>(
  {
    key: { type: String, enum: ['singleton'], required: true, default: 'singleton' },
    creditPacks: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            name: { type: String, required: true },
            credits: { type: Number, required: true, min: 1 },
            pricePaise: integerPaise,
            // The storefront's highlighted pack; at most one (validated on PATCH).
            popular: { type: Boolean },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    plans: {
      type: [
        new Schema(
          {
            plan: { type: String, enum: SUBSCRIPTION_PLANS, required: true },
            monthlyCredits: { type: Number, required: true, min: 0 },
            monthlyPricePaise: integerPaise,
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    escrowFeePaise: integerPaise,
    // A percentage, not paise. Stored so a GST change is a config edit rather
    // than a deploy.
    gstRatePercent: { type: Number, required: true, min: 0, max: 100 },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

PricingConfigSchema.index({ key: 1 }, { unique: true });

export const PricingConfig = registerModel<PricingConfigDoc>('PricingConfig', PricingConfigSchema);
