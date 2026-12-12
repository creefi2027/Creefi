import { Router, type Request, type Response, type NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { loginSchema, resetPasswordSchema, signupSchema, type ResetPasswordInput } from '@creefi/shared-types';
import { redeemResetLink } from '../services/adminAccounts';
import { requireAuth, signToken } from '../middleware/auth';
import { authRateLimiter, loginAccountLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { ConflictError, UnauthorizedError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { ConsentRecord } from '../models/ConsentRecord';
import { CreatorProfile } from '../models/CreatorProfile';
import { CreditWallet } from '../models/CreditWallet';
import { User } from '../models/User';

export const CONSENT_POLICY_VERSION = '2026-08-01';

const BCRYPT_ROUNDS = 12;

export const authRouter = Router();

/**
 * Signup. Creates the User, its role profile, the DPDP consent record, and (for
 * brands) an empty credit wallet — all in one transaction, so a crash midway
 * cannot leave a user with no profile or a brand with no wallet.
 */
authRouter.post(
  '/signup',
  authRateLimiter,
  validateBody(signupSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    const body = req.body as ReturnType<typeof signupSchema.parse>;

    try {
      const existing = await User.findOne({ email: body.email }).select('_id');
      if (existing) throw new ConflictError('An account with that email already exists');

      const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
      const session = await mongoose.startSession();

      let userId = '';
      try {
        await session.withTransaction(async () => {
          const [user] = await User.create(
            [{ role: body.role, email: body.email, passwordHash }],
            { session },
          );
          if (!user) throw new Error('signup: user creation returned no document');
          userId = user.id;

          if (body.role === 'creator') {
            await CreatorProfile.create(
              [{ userId: user._id, displayName: body.displayName }],
              { session },
            );
          } else {
            const [brand] = await BrandProfile.create(
              [
                {
                  userId: user._id,
                  companyName: body.companyName,
                  city: body.city,
                  industryCategory: body.industryCategory,
                },
              ],
              { session },
            );
            if (!brand) throw new Error('signup: brand profile creation returned no document');
            await CreditWallet.create([{ brandId: brand._id, balance: 0 }], { session });
          }

          await ConsentRecord.create(
            [
              {
                userId: user._id,
                purpose: 'matchmaking',
                granted: true,
                policyVersion: CONSENT_POLICY_VERSION,
                ipAddress: req.ip,
                userAgent: req.headers['user-agent'],
              },
            ],
            { session },
          );
        });
      } finally {
        await session.endSession();
      }

      const token = signToken({ sub: userId, role: body.role, email: body.email });
      res.status(201).json({ token, user: { id: userId, role: body.role, email: body.email } });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  '/login',
  authRateLimiter,
  loginAccountLimiter,
  validateBody(loginSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body as { email: string; password: string };

      const user = await User.findOne({ email }).select('+passwordHash role email isActive');
      // One message for both branches: distinguishing them tells an attacker
      // which addresses are registered.
      if (!user || !user.isActive) throw new UnauthorizedError('Invalid email or password');

      const ok = await bcrypt.compare(password, user.passwordHash);
      if (!ok) throw new UnauthorizedError('Invalid email or password');

      const token = signToken({ sub: user.id, role: user.role, email: user.email });
      res.json({ token, user: { id: user.id, role: user.role, email: user.email } });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Redeem a support-issued reset link. Public by necessity — the user cannot
 * sign in — so it sits behind the credential rate limiter. Every session issued
 * before the reset stops working (requireAuth checks passwordChangedAt).
 */
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { token, password } = req.body as ResetPasswordInput;
      await redeemResetLink(token, password);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.get('/me', requireAuth, (req: Request, res: Response) => {
  res.json({ user: req.user });
});
