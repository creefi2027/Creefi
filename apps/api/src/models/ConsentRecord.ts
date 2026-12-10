import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * DPDP Act 2023 consent — CLAUDE.md Section 11.
 *
 * "Store the consent record, don't just show a checkbox and forget it." One
 * immutable row per consent event, so a withdrawal never overwrites the history
 * of what was agreed and when.
 */
export interface ConsentRecordDoc extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  purpose: 'matchmaking';
  granted: boolean;
  policyVersion: string;
  ipAddress?: string;
  userAgent?: string;
  recordedAt: Date;
}

const ConsentRecordSchema = new Schema<ConsentRecordDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // Purpose-limited: matchmaking is the only purpose Creefi collects for.
    // Any new purpose needs its own consent event, never a silent widening.
    purpose: { type: String, enum: ['matchmaking'], required: true, default: 'matchmaking' },
    granted: { type: Boolean, required: true },
    policyVersion: { type: String, required: true },
    ipAddress: { type: String, select: false },
    userAgent: { type: String, select: false },
    recordedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: false },
);

ConsentRecordSchema.index({ userId: 1, recordedAt: -1 });
ConsentRecordSchema.index({ userId: 1, purpose: 1, recordedAt: -1 });

export const ConsentRecord = registerModel<ConsentRecordDoc>('ConsentRecord', ConsentRecordSchema);
