import rateLimit from 'express-rate-limit';
import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Proposal } from '../models/Proposal';
import { getRateLimitConfig } from '../services/rateLimitConfig';

/**
 * Proposal send limiter — CLAUDE.md Rule 13 / Section 6.6, PRD 11.1.
 *
 * Keyed on the brand profile, not the IP: the limit is a per-brand quota, and
 * one brand switching networks must not reset it. The limit itself is read from
 * the admin-edited RateLimitConfig on every send, and the count is the brand's
 * own proposals inside the rolling window, so it survives a restart and holds
 * across instances (an in-memory counter does neither).
 *
 * Mounted before the credit transaction opens, so a blocked send never touches
 * the wallet and never creates a Proposal.
 */
export async function proposalRateLimiter(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const brandId = req.user?.brandProfileId;
    if (!brandId) {
      next();
      return;
    }

    const config = await getRateLimitConfig();
    const windowMs = config.proposalWindowMinutes * 60_000;
    const since = new Date(Date.now() - windowMs);

    const recent = await Proposal.find({ brandId, createdAt: mongoose.trusted({ $gte: since }) })
      .sort({ createdAt: 1 })
      .limit(config.proposalMaxPerWindow)
      .select('createdAt')
      .lean();

    res.setHeader('RateLimit-Limit', String(config.proposalMaxPerWindow));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, config.proposalMaxPerWindow - recent.length)));

    if (recent.length >= config.proposalMaxPerWindow) {
      const oldest = recent[0]!.createdAt as Date;
      const retryAfterS = Math.max(1, Math.ceil((oldest.getTime() + windowMs - Date.now()) / 1000));
      res.setHeader('Retry-After', String(retryAfterS));
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: `You can send ${config.proposalMaxPerWindow} proposals every ${config.proposalWindowMinutes} minutes. Try again later.`,
        },
      });
      return;
    }

    next();
  } catch (err) {
    next(err);
  }
}

const TOO_MANY = {
  error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' },
};

/**
 * Credential endpoints, keyed on IP.
 *
 * The ceiling is deliberately generous: in production every login and signup
 * arrives from the web app's server (Vercel), so all users share a handful of
 * egress IPs. A tight per-IP limit there locks everyone out at once. This one
 * only stops a single address hammering the API directly; per-account guessing
 * is stopped by loginAccountLimiter below.
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: TOO_MANY,
});

/**
 * Failed login attempts per account — 10 per 15 minutes per email address, whichever
 * IP they come from. This is the brute-force control for one account.
 */
export const loginAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  // Only failures count: a user signing in successfully is never throttled.
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const email = (req.body as { email?: unknown } | undefined)?.email;
    return `login:${typeof email === 'string' ? email.trim().toLowerCase().slice(0, 254) : 'none'}`;
  },
  message: TOO_MANY,
});
