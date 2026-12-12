import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { ROLES, type Role } from '@creefi/shared-types';

export interface UserDoc extends Document<Types.ObjectId> {
  role: Role;
  email: string;
  phone?: string;
  passwordHash: string;
  isActive: boolean;
  /** Set by admin suspension; distinguishes a suspended login from a deleted one. */
  suspendedAt?: Date;
  /** Tokens issued before this instant are refused by requireAuth. */
  passwordChangedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<UserDoc>(
  {
    role: { type: String, enum: ROLES, required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, select: false },
    // Never returned by a default query. Login must opt in with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    isActive: { type: Boolean, default: true },
    suspendedAt: { type: Date },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true },
);

UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1, isActive: 1 });

export const User = registerModel<UserDoc>('User', UserSchema);
