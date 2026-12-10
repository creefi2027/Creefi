import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

export const RESERVATION_STATUSES = ['reserved', 'consumed', 'released'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const SETTLE_REASONS = [
  'accepted',
  // Legacy (pre ADR-0006): a counter consumed on the spot.
  'countered',
  'counter-accepted',
  'counter-declined',
  'declined',
  'expired',
  'withdrawn',
  'cancelled',
] as const;
export type SettleReason = (typeof SETTLE_REASONS)[number];

/**
 * One protected credit held for one proposal — ADR-0002.
 *
 * The unique proposalId index is the guarantee that a proposal reserves at most
 * once; the status guard on every settlement (`status: 'reserved'`) is the
 * guarantee that it settles at most once. Documents are never deleted.
 */
export interface CreditReservationDoc extends Document<Types.ObjectId> {
  brandId: Types.ObjectId;
  proposalId: Types.ObjectId;
  units: number;
  status: ReservationStatus;
  settleReason?: SettleReason;
  settledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CreditReservationSchema = new Schema<CreditReservationDoc>(
  {
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    proposalId: { type: Schema.Types.ObjectId, ref: 'Proposal', required: true },
    units: { type: Number, required: true, min: 1, validate: Number.isInteger },
    status: { type: String, enum: RESERVATION_STATUSES, required: true, default: 'reserved' },
    settleReason: { type: String, enum: SETTLE_REASONS },
    settledAt: { type: Date },
  },
  { timestamps: true },
);

CreditReservationSchema.index({ proposalId: 1 }, { unique: true });
CreditReservationSchema.index({ brandId: 1, status: 1 });

export const CreditReservation = registerModel<CreditReservationDoc>(
  'CreditReservation',
  CreditReservationSchema,
);
