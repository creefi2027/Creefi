import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import {
  CONTACT_REVEAL_METHODS,
  SHAREABLE_CONTACT_FIELDS,
  type ContactRevealMethod,
  type ShareableContactField,
} from '@creefi/shared-types';

/**
 * The single source of truth for whether a brand may see a creator's contact
 * details — CLAUDE.md Section 2. Existence of a `granted` document for the
 * (creatorId, brandId) pair is the entire authorisation check.
 *
 * `sharedFields` is an explicit list, never a boolean: a creator can hand over
 * a phone number without handing over an email.
 */
export interface ContactRevealDoc extends Document<Types.ObjectId> {
  proposalId?: Types.ObjectId;
  contactRequestId?: Types.ObjectId;
  creatorId: Types.ObjectId;
  brandId: Types.ObjectId;
  method: ContactRevealMethod;
  sharedFields: ShareableContactField[];
  status: 'granted' | 'revoked';
  sharedAt: Date;
  revokedAt?: Date;
}

const ContactRevealSchema = new Schema<ContactRevealDoc>(
  {
    proposalId: { type: Schema.Types.ObjectId, ref: 'Proposal' },
    contactRequestId: { type: Schema.Types.ObjectId, ref: 'ContactRequest' },
    creatorId: { type: Schema.Types.ObjectId, ref: 'CreatorProfile', required: true },
    brandId: { type: Schema.Types.ObjectId, ref: 'BrandProfile', required: true },
    method: { type: String, enum: CONTACT_REVEAL_METHODS, required: true },
    sharedFields: {
      type: [String],
      enum: SHAREABLE_CONTACT_FIELDS,
      required: true,
      validate: {
        validator: (v: string[]) => v.length > 0 && new Set(v).size === v.length,
        message: 'sharedFields must be a non-empty list of unique fields',
      },
    },
    status: { type: String, enum: ['granted', 'revoked'], required: true, default: 'granted' },
    sharedAt: { type: Date, required: true, default: () => new Date() },
    revokedAt: { type: Date },
  },
  { timestamps: false },
);

// A reveal belongs to exactly one thread. Neither or both is a bug that would
// otherwise produce an ownerless grant.
ContactRevealSchema.pre('validate', function (next) {
  const hasProposal = Boolean(this.proposalId);
  const hasRequest = Boolean(this.contactRequestId);
  if (hasProposal === hasRequest) {
    next(new Error('ContactReveal requires exactly one of proposalId or contactRequestId'));
    return;
  }
  next();
});

ContactRevealSchema.index({ proposalId: 1 }, { unique: true, sparse: true });
ContactRevealSchema.index({ contactRequestId: 1 }, { unique: true, sparse: true });
// The hot path: the Section 2 authorisation lookup on every creator-facing read.
ContactRevealSchema.index({ creatorId: 1, brandId: 1, status: 1 });

export const ContactReveal = registerModel<ContactRevealDoc>('ContactReveal', ContactRevealSchema);
