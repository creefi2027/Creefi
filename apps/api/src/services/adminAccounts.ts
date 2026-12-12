import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import type { AdminAccountSearchInput } from '@creefi/shared-types';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { CreatorProfile } from '../models/CreatorProfile';
import { PasswordResetToken } from '../models/PasswordResetToken';
import { User, type UserDoc } from '../models/User';
import { writeAuditLog } from './trust';

/**
 * Support tooling for accounts — looking someone up, a single-use reset link,
 * and suspension. Every mutation is audited (CLAUDE.md Section 5).
 *
 * What this deliberately never touches: a creator's gated contact fields. An
 * admin sees the sign-in email (needed to find the account), the role, the
 * display or company name, and status — nothing a ContactReveal guards.
 */

const PAGE_SIZE = 25;
const RESET_TTL_MS = 30 * 60 * 1000;
const BCRYPT_ROUNDS = 12;
const DELETED_SUFFIX = '@deleted.creefi.invalid';

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

export type AccountStatus = 'active' | 'suspended' | 'deleted';

export interface AdminAccountView {
  id: string;
  role: 'brand' | 'creator' | 'admin';
  email: string;
  name: string | null;
  status: AccountStatus;
  createdAt: string;
}

function statusOf(user: Pick<UserDoc, 'isActive' | 'suspendedAt' | 'email'>): AccountStatus {
  if (user.email.endsWith(DELETED_SUFFIX)) return 'deleted';
  if (user.suspendedAt) return 'suspended';
  return user.isActive ? 'active' : 'suspended';
}

export async function searchAccounts(
  input: AdminAccountSearchInput,
): Promise<{ accounts: AdminAccountView[]; total: number; page: number; limit: number }> {
  const filter: Record<string, unknown> = {};
  if (input.role) filter.role = input.role;
  if (input.q) filter.email = new RegExp(escapeRegex(input.q.toLowerCase()));

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((input.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select('role email isActive suspendedAt createdAt')
      .lean(),
    User.countDocuments(filter),
  ]);

  const ids = users.map((u) => u._id);
  const [brands, creators] = await Promise.all([
    BrandProfile.find({ userId: mongoose.trusted({ $in: ids }) }).select('userId companyName').lean(),
    CreatorProfile.find({ userId: mongoose.trusted({ $in: ids }) }).select('userId displayName').lean(),
  ]);
  const names = new Map<string, string>();
  for (const b of brands) names.set(b.userId.toString(), b.companyName);
  for (const c of creators) names.set(c.userId.toString(), c.displayName);

  return {
    accounts: users.map((u) => ({
      id: u._id.toString(),
      role: u.role,
      email: u.email,
      name: names.get(u._id.toString()) ?? null,
      status: statusOf(u),
      createdAt: u.createdAt.toISOString(),
    })),
    total,
    page: input.page,
    limit: PAGE_SIZE,
  };
}

/** The target must exist, not be deleted, and not be an admin. */
async function loadTarget(userId: string, actorId: string) {
  const user = await User.findById(userId).select('role email isActive suspendedAt');
  if (!user) throw new NotFoundError('Account not found');
  if (statusOf(user) === 'deleted') throw new ForbiddenError('This account was deleted by its owner');
  // One admin taking over or locking out another is not a support action.
  if (user.role === 'admin' || user.id === actorId) {
    throw new ForbiddenError('Admin accounts cannot be changed from here');
  }
  return user;
}

/**
 * Issue a single-use reset link. Any earlier unused link for the same account
 * stops working, so only the newest link handed out is ever live. The raw
 * token is returned once and never stored.
 */
export async function issueResetLink(
  adminId: string,
  userId: string,
): Promise<{ token: string; expiresAt: string }> {
  const user = await loadTarget(userId, adminId);
  if (!user.isActive) throw new ForbiddenError('Reactivate this account before resetting its password');

  const now = new Date();
  await PasswordResetToken.updateMany(
    { userId: user._id, usedAt: mongoose.trusted({ $exists: false }) },
    { $set: { usedAt: now } },
  );

  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + RESET_TTL_MS);
  const doc = await PasswordResetToken.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt,
    issuedBy: adminId,
  });

  await writeAuditLog({
    adminId,
    action: 'account.reset-link.issue',
    targetType: 'User',
    targetId: user.id,
    metadata: { resetTokenId: doc.id, expiresAt: expiresAt.toISOString() },
  });

  return { token, expiresAt: expiresAt.toISOString() };
}

export async function setSuspended(
  adminId: string,
  userId: string,
  suspend: boolean,
  reason: string,
): Promise<AdminAccountView['status']> {
  const user = await loadTarget(userId, adminId);

  if (suspend) {
    user.isActive = false;
    user.suspendedAt = new Date();
  } else {
    user.isActive = true;
    user.suspendedAt = undefined;
  }
  await user.save();

  await writeAuditLog({
    adminId,
    action: suspend ? 'account.suspend' : 'account.reactivate',
    targetType: 'User',
    targetId: user.id,
    metadata: { reason },
  });

  return statusOf(user);
}

/**
 * Redeem a reset link. Consuming the token and setting the password happen in
 * one transaction, and the token is claimed with a guarded update, so two
 * concurrent redemptions of one link cannot both succeed.
 */
export async function redeemResetLink(token: string, password: string): Promise<void> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const now = new Date();
      const claimed = await PasswordResetToken.findOneAndUpdate(
        {
          tokenHash: hashToken(token),
          usedAt: mongoose.trusted({ $exists: false }),
          expiresAt: mongoose.trusted({ $gt: now }),
        },
        { $set: { usedAt: now } },
        { new: true, session },
      );
      if (!claimed) throw new UnauthorizedError('This reset link has expired or was already used');

      const updated = await User.findOneAndUpdate(
        { _id: claimed.userId, isActive: true },
        { $set: { passwordHash, passwordChangedAt: now } },
        { session },
      );
      if (!updated) throw new UnauthorizedError('This reset link has expired or was already used');
    });
  } finally {
    await session.endSession();
  }
}
