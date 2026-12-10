import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@creefi/shared-types';
import { ForbiddenError, UnauthorizedError } from '../lib/errors';

/**
 * Role gate — CLAUDE.md Rule 8. Every protected route carries one of these.
 * Hiding a button in the frontend is never sufficient; assume every endpoint
 * will be hit directly with a valid token for the wrong role.
 */
export function requireRole(...allowed: Role[]) {
  return function roleGuard(req: Request, _res: Response, next: NextFunction): void {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!allowed.includes(req.user.role)) {
      next(new ForbiddenError(`This endpoint requires role: ${allowed.join(' or ')}`));
      return;
    }
    next();
  };
}

/**
 * A brand-role user with no BrandProfile cannot act as a brand — every
 * brand route filters by brandProfileId, and an undefined filter value in
 * Mongoose matches everything rather than nothing.
 */
export function requireBrandProfile(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user?.brandProfileId) {
    next(new ForbiddenError('Complete your brand profile before using this endpoint'));
    return;
  }
  next();
}

export function requireCreatorProfile(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user?.creatorProfileId) {
    next(new ForbiddenError('Complete your creator profile before using this endpoint'));
    return;
  }
  next();
}
