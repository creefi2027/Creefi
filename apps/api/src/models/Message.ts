import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * A chat message. Insertable only into an unlocked thread — CLAUDE.md Section 6.5.
 * The route handler calls assertThreadUnlocked() before creating one; this
 * schema only guarantees the document is well-formed.
 */
export interface MessageDoc extends Document<Types.ObjectId> {
  proposalId?: Types.ObjectId;
  contactRequestId?: Types.ObjectId;
  senderId: Types.ObjectId;
  text: string;
  createdAt: Date;
}

const MessageSchema = new Schema<MessageDoc>(
  {
    proposalId: { type: Schema.Types.ObjectId, ref: 'Proposal' },
    contactRequestId: { type: Schema.Types.ObjectId, ref: 'ContactRequest' },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 4000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

MessageSchema.pre('validate', function (next) {
  const hasProposal = Boolean(this.proposalId);
  const hasRequest = Boolean(this.contactRequestId);
  if (hasProposal === hasRequest) {
    next(new Error('Message requires exactly one of proposalId or contactRequestId'));
    return;
  }
  next();
});

MessageSchema.index({ proposalId: 1, createdAt: 1 }, { sparse: true });
MessageSchema.index({ contactRequestId: 1, createdAt: 1 }, { sparse: true });

export const Message = registerModel<MessageDoc>('Message', MessageSchema);
