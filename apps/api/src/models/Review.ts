import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/** Post-deal rating — PRD Section 9 & 7.2. Built in Sprint 6. */
export interface ReviewDoc extends Document<Types.ObjectId> {
  dealId: Types.ObjectId;
  raterId: Types.ObjectId;
  rating: number;
  text: string;
  createdAt: Date;
}

const ReviewSchema = new Schema<ReviewDoc>(
  {
    dealId: { type: Schema.Types.ObjectId, ref: 'Deal', required: true },
    raterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: { validator: Number.isInteger, message: 'rating must be a whole number 1-5' } },
    text: { type: String, default: '', trim: true, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

ReviewSchema.index({ dealId: 1, raterId: 1 }, { unique: true }); // one review per rater per deal
ReviewSchema.index({ dealId: 1 });

export const Review = registerModel<ReviewDoc>('Review', ReviewSchema);
