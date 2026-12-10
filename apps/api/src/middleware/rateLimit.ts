import rateLimit from 'express-rate-limit';
import type { Request } from 'express';
import { env } from '../config/env';

/**
 * Proposal send limiter — CLAUDE.md Rule 13 / Section 6.6, PRD 11.1.
 *
 * Keyed on the brand profile, not the IP: the limit is a per-brand quota, and
 * one brand switching networks must not reset it. Mounted before the credit
 * transaction opens, so a blocked send never touches the wallet.
 */
export const proposalRateLimiter = rateLimit({
  windowMs: env().PROPOSAL_RATE_LIMIT_WINDOW_MS,
  limit: env().PROPOSAL_RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.brandProfileId ?? req.ip ?? 'unknown',
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many proposals sent. Try again later.',
    },
  },
});

/** Blunt limiter for credential endpoints, keyed on IP. */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' },
  },
});
