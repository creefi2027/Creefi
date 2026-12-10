import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * Optional escrow path only — CLAUDE.md Rule 4.
 *
 * There is deliberately no commission field here. Creefi never takes a
 * percentage of `amount`. The only money Creefi may charge on this document is
 * a flat, opt-in escrow convenience fee.
 */
export interface DealDoc extends Document<Types.ObjectId> {
  proposalId: Types.ObjectId;
  amount: number;
  escrowUsed: boolean;
  status: 'pending' | 'paid' | 'released' | 'disputed';
  razorpayOrderId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DealSchema = new Schema<DealDoc>(
  {
    proposalId: { type: Schema.Types.ObjectId, ref: 'Proposal', required: true },
    amount: { type: Number, required: true, min: 0 },
    escrowUsed: { type: Boolean, required: true, default: false },
    status: {
      type: String,
      enum: ['pending', 'paid', 'released', 'disputed'],
      required: true,
      default: 'pending',
    },
    razorpayOrderId: { type: String },
  },
  { timestamps: true },
);

DealSchema.index({ proposalId: 1 }, { unique: true });
DealSchema.index({ status: 1, updatedAt: -1 }); // dispute workspace queue
DealSchema.index({ razorpayOrderId: 1 }, { unique: true, sparse: true });

export const Deal = registerModel<DealDoc>('Deal', DealSchema);
