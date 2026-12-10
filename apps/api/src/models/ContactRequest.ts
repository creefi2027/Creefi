import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { CONTACT_REQUEST_STATUSES, type ContactRequestStatus } from '@creefi/shared-types';

/**
 * A creator reaching outward to a brand — PRD 6.5(b) / 7.3, CLAUDE.md Section 6.5.
 *
 * An open request unlocks that thread's chat. It reveals nothing: contact fields
 * still require a separate ContactReveal. The creator is starting a conversation,
 * not handing over a phone number.
 */
export interface ContactRequestDoc extends Document<Types.ObjectId> {
  creatorId: Types.ObjectId;
  brandId: Types.ObjectId;
  messageText: string;
  status: ContactRequestStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ContactRequestSchema = new Schema<ContactRequestDoc>(
  {
    creatorId: { type: Schema.Types.ObjectId, ref: 'CreatorProfile', required: true },
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    messageText: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: CONTACT_REQUEST_STATUSES, required: true, default: 'open' },
  },
  { timestamps: true },
);

// One request per (creator, brand) pair. Re-reaching after a withdrawal reopens
// the same document rather than piling up duplicates in the brand's inbox.
ContactRequestSchema.index({ creatorId: 1, brandId: 1 }, { unique: true });
ContactRequestSchema.index({ brandId: 1, status: 1, createdAt: -1 });

export const ContactRequest = registerModel<ContactRequestDoc>('ContactRequest', ContactRequestSchema);
