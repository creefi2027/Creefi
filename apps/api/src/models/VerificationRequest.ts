import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

export interface VerificationRequestDoc extends Document<Types.ObjectId> {
  creatorId: Types.ObjectId;
  status: 'pending' | 'approved' | 'rejected';
  kycDocs: string[];
  engagementAuditScore?: number;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationRequestSchema = new Schema<VerificationRequestDoc>(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: 'CreatorProfile', required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], required: true, default: 'pending' },
    // KYC document references. Storage keys, never the documents themselves.
    kycDocs: { type: [String], default: [], select: false },
    engagementAuditScore: { type: Number, min: 0, max: 100 },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  { timestamps: true },
);

VerificationRequestSchema.index({ status: 1, createdAt: 1 }); // admin queue, oldest first
VerificationRequestSchema.index({ creatorId: 1, status: 1 });

export const VerificationRequest = registerModel<VerificationRequestDoc>(
  'VerificationRequest',
  VerificationRequestSchema,
);
