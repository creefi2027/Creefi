import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UnauthorizedError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { CreatorProfile } from '../models/CreatorProfile';
import { User } from '../models/User';

export interface JwtPayload {
  sub: string;
  role: string;
  email: string;
  /** Set by jsonwebtoken on sign; seconds since epoch. */
  iat?: number;
}

export function signToken(payload: JwtPayload): string {
  const { JWT_SECRET, JWT_EXPIRES_IN } = env();
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);
}

/**
 * Verifies the bearer token and attaches req.user.
 *
 * The profile id is resolved from the database on every request rather than
 * carried in the token: a token minted before a profile existed, or after a
 * user was deactivated, must not keep working.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedError('Missing bearer token');

    const token = header.slice('Bearer '.length).trim();
    if (!token) throw new UnauthorizedError('Missing bearer token');

    let payload: JwtPayload;
    try {
      payload = jwt.verify(token, env().JWT_SECRET) as JwtPayload;
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }

    const user = await User.findById(payload.sub).select('role email isActive passwordChangedAt');
    if (!user || !user.isActive) throw new UnauthorizedError('Account not found or deactivated');
    // A password reset ends every session issued before it: whoever held the
    // old password may also hold an old token. `iat` has one-second resolution,
    // so a token from the reset's own second is refused too (inclusive).
    if (
      user.passwordChangedAt &&
      (payload.iat ?? 0) <= Math.floor(user.passwordChangedAt.getTime() / 1000)
    ) {
      throw new UnauthorizedError('Your password was reset. Sign in again.');
    }

    req.user = { id: user.id, role: user.role, email: user.email };

    if (user.role === 'brand') {
      const profile = await BrandProfile.findOne({ userId: user._id }).select('_id');
      if (profile) req.user.brandProfileId = profile.id;
    } else if (user.role === 'creator') {
      const profile = await CreatorProfile.findOne({ userId: user._id }).select('_id');
      if (profile) req.user.creatorProfileId = profile.id;
    }

    next();
  } catch (err) {
    next(err);
  }
}
