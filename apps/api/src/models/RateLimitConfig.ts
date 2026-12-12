import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * Admin-editable proposal send limit — CLAUDE.md Rule 13 / Section 6.6.
 *
 * "Limit values live in admin-editable config, not hardcoded in the
 * middleware." The env values PROPOSAL_RATE_LIMIT_WINDOW_MS / _MAX are only the
 * seed used the first time this singleton is read.
 */
export interface RateLimitConfigDoc extends Document<Types.ObjectId> {
  key: 'singleton';
  /** Rolling window, in minutes. */
  proposalWindowMinutes: number;
  /** Proposals one brand may send inside the window. */
  proposalMaxPerWindow: number;
  updatedAt: Date;
}

const RateLimitConfigSchema = new Schema<RateLimitConfigDoc>(
  {
    key: { type: String, enum: ['singleton'], required: true, default: 'singleton' },
    proposalWindowMinutes: { type: Number, required: true, min: 1, max: 10_080 },
    proposalMaxPerWindow: { type: Number, required: true, min: 1, max: 1_000 },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

RateLimitConfigSchema.index({ key: 1 }, { unique: true });

export const RateLimitConfig = registerModel<RateLimitConfigDoc>(
  'RateLimitConfig',
  RateLimitConfigSchema,
);
