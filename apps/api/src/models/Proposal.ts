import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import {
  COMPENSATION_TYPES,
  PROPOSAL_CHARGE_PATHS,
  PROPOSAL_STATUSES,
  type CompensationType,
  type ProposalChargePath,
  type ProposalStatus,
} from '@creefi/shared-types';

export interface Counteroffer {
  compensationType: CompensationType;
  cashPaise?: number;
  barterDescription?: string;
  deliverables: string;
  deliveryDays: number;
  message: string;
  validUntil: Date;
  createdAt: Date;
  /** The brand's answer (ADR-0006). Absent while the counter is open. */
  decision?: 'accepted' | 'declined';
  decidedAt?: Date;
}

export interface ProposalDoc extends Document<Types.ObjectId> {
  brandId: Types.ObjectId;
  creatorId: Types.ObjectId;
  briefText: string;
  status: ProposalStatus;
  creditSpent: number;
  chargePath: ProposalChargePath;
  /** Set (in DB time) only for protected-credit proposals. */
  expiresAt?: Date;
  counteroffer?: Counteroffer;
  /** Client-supplied Idempotency-Key, unique per brand. */
  idempotencyKey?: string;
  /** SHA-256 of the canonical request, to detect a reused key with a different payload. */
  requestHash?: string;
  createdAt: Date;
  respondedAt?: Date;
  updatedAt: Date;
}

const CounterofferSchema = new Schema<Counteroffer>(
  {
    compensationType: { type: String, enum: COMPENSATION_TYPES, required: true },
    cashPaise: { type: Number, min: 1, validate: Number.isInteger },
    barterDescription: { type: String, trim: true, maxlength: 500 },
    deliverables: { type: String, required: true, trim: true, maxlength: 1000 },
    deliveryDays: { type: Number, required: true, min: 1, max: 365 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    validUntil: { type: Date, required: true },
    createdAt: { type: Date, required: true },
    decision: { type: String, enum: ['accepted', 'declined'] },
    decidedAt: { type: Date },
  },
  { _id: false },
);

const ProposalSchema = new Schema<ProposalDoc>(
  {
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    creatorId: { type: Schema.Types.ObjectId, ref: 'CreatorProfile', required: true },
    briefText: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: PROPOSAL_STATUSES, required: true, default: 'sent' },
    // Always 1 at MVP; numeric so variable pricing needs no migration.
    creditSpent: { type: Number, required: true, default: 1, min: 0 },
    chargePath: { type: String, enum: PROPOSAL_CHARGE_PATHS, required: true, default: 'spend' },
    expiresAt: { type: Date },
    counteroffer: { type: CounterofferSchema },
    idempotencyKey: { type: String, maxlength: 128 },
    requestHash: { type: String, maxlength: 64 },
    respondedAt: { type: Date },
  },
  { timestamps: true },
);

ProposalSchema.index({ brandId: 1, createdAt: -1 });
ProposalSchema.index({ creatorId: 1, status: 1 });
ProposalSchema.index({ brandId: 1, creatorId: 1, createdAt: -1 });
// Expiry worker scan (V2 Section 11: index (status, expires_at)).
ProposalSchema.index({ status: 1, expiresAt: 1 });
// Idempotent send: one proposal per (brand, key).
ProposalSchema.index(
  { brandId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $exists: true } } },
);
// At most one pending protected request per brand+creator (V2 DUPLICATE_PENDING).
// expiresAt exists only on protected proposals, so V1 behaviour is untouched.
// A 'countered' proposal can only come from a 'sent' one, so this index plus
// the in-transaction open-request check (sent OR countered) covers ADR-0006.
ProposalSchema.index(
  { brandId: 1, creatorId: 1 },
  {
    unique: true,
    name: 'one_pending_protected_per_pair',
    partialFilterExpression: { status: 'sent', expiresAt: { $exists: true } },
  },
);

export const Proposal = registerModel<ProposalDoc>('Proposal', ProposalSchema);
