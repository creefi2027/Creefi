import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';

/**
 * A single-use password reset link, issued by support (admin) until
 * self-serve reset by email exists (backlog C07).
 *
 * Only the SHA-256 of the token is stored: a database read cannot be turned
 * into a working link. The TTL index removes rows shortly after expiry.
 */
export interface PasswordResetTokenDoc extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  issuedBy: Types.ObjectId;
  createdAt: Date;
}

const PasswordResetTokenSchema = new Schema<PasswordResetTokenDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

PasswordResetTokenSchema.index({ tokenHash: 1 }, { unique: true });
PasswordResetTokenSchema.index({ userId: 1, usedAt: 1 });
PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 });

export const PasswordResetToken = registerModel<PasswordResetTokenDoc>(
  'PasswordResetToken',
  PasswordResetTokenSchema,
);
