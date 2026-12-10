import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

export interface BrandProfileDoc extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  companyName: string;
  city: string;
  industryCategory: string;
  gstNumber?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BrandProfileSchema = new Schema<BrandProfileDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    industryCategory: { type: String, required: true, trim: true, maxlength: 80 },
    gstNumber: { type: String, trim: true, uppercase: true, maxlength: 15 },
  },
  { timestamps: true },
);

BrandProfileSchema.index({ userId: 1 }, { unique: true });
BrandProfileSchema.index({ city: 1, industryCategory: 1 });

export const BrandProfile = registerModel<BrandProfileDoc>('BrandProfile', BrandProfileSchema);
