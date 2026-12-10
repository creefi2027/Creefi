import { Schema, type Document, type Types } from 'mongoose';
import { registerModel } from '../lib/model';
import { ROLES, type Role } from '@creefi/shared-types';

export interface UserDoc extends Document<Types.ObjectId> {
  role: Role;
  email: string;
  phone?: string;
  passwordHash: string;
  isActive: boolean;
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
  },
  { timestamps: true },
);

UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1, isActive: 1 });

export const User = registerModel<UserDoc>('User', UserSchema);
