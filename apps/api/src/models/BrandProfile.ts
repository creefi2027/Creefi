import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

export interface BrandProfileDoc extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  companyName: string;
  city: string;
  industryCategory: string;
  gstNumber?: string;
  /**
   * Mutual opt-in for creator outreach (D03): only brands that switched this on
   * appear in GET /api/brands, and only they can receive a ContactRequest.
   */
  openToCreatorOutreach: boolean;
  /** Set when the account is deleted (DPDP). The row stays for invoices. */
  deletedAt?: Date;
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
    openToCreatorOutreach: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

BrandProfileSchema.index({ userId: 1 }, { unique: true });
BrandProfileSchema.index({ city: 1, industryCategory: 1 });
// The creator-side brand directory (GET /api/brands).
BrandProfileSchema.index({ openToCreatorOutreach: 1, industryCategory: 1, companyName: 1 });

export const BrandProfile = registerModel<BrandProfileDoc>('BrandProfile', BrandProfileSchema);
