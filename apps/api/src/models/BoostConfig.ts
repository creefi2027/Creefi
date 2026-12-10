import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { DEFAULT_BOOST_WEIGHTS, DEFAULT_TIER_WEIGHTS, type Tier } from '@creefi/shared-types';

/**
 * Admin-editable singleton driving search ranking — CLAUDE.md Section 6.2.
 * The ranking service reads this document; weights are never hardcoded in a query.
 */
export interface BoostConfigDoc extends Document<Types.ObjectId> {
  key: 'singleton';
  tierWeights: Record<Tier, number>;
  engagementWeight: number;
  responseWeight: number;
  dealRateWeight: number;
  updatedAt: Date;
}

const BoostConfigSchema = new Schema<BoostConfigDoc>(
  {
    // A fixed key plus a unique index is what makes this a true singleton —
    // there is no second row to disagree with the first.
    key: { type: String, enum: ['singleton'], required: true, default: 'singleton' },
    tierWeights: {
      nano: { type: Number, required: true, default: DEFAULT_TIER_WEIGHTS.nano },
      micro: { type: Number, required: true, default: DEFAULT_TIER_WEIGHTS.micro },
      mid: { type: Number, required: true, default: DEFAULT_TIER_WEIGHTS.mid },
      macro: { type: Number, required: true, default: DEFAULT_TIER_WEIGHTS.macro },
      mega: { type: Number, required: true, default: DEFAULT_TIER_WEIGHTS.mega },
    },
    engagementWeight: { type: Number, required: true, default: DEFAULT_BOOST_WEIGHTS.engagementWeight },
    responseWeight: { type: Number, required: true, default: DEFAULT_BOOST_WEIGHTS.responseWeight },
    dealRateWeight: { type: Number, required: true, default: DEFAULT_BOOST_WEIGHTS.dealRateWeight },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

BoostConfigSchema.index({ key: 1 }, { unique: true });

export const BoostConfig = registerModel<BoostConfigDoc>('BoostConfig', BoostConfigSchema);
