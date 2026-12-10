import { Router, type NextFunction, type Request, type Response } from 'express';
import { objectIdSchema } from '@creefi/shared-types';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validateBody, validateParams } from '../middleware/validate';
import { createReview, raiseDispute } from '../services/trust';

/**
 * Deal actions available to both parties — disputes and reviews.
 *
 * One router, like chat, because both sides use the same path. Two routers
 * defining `/deals/:id/dispute` would mean whichever mounts first answers for
 * everyone, and its role guard would reject the other party before their router
 * ever saw the request.
 *
 * Role decides nothing here beyond which id is checked; being a party to the
 * deal is what grants access, and the service enforces that.
 */
export const dealsRouter = Router();

const bothParties = [requireAuth, requireRole('brand', 'creator')] as const;
const idParam = z.object({ id: objectIdSchema });

const actorOf = (req: Request) =>
  req.user!.role === 'brand'
    ? ({ userRole: 'brand' as const, brandProfileId: req.user!.brandProfileId })
    : ({ userRole: 'creator' as const, creatorProfileId: req.user!.creatorProfileId });

dealsRouter.post(
  '/deals/:id/dispute',
  ...bothParties,
  validateParams(idParam),
  validateBody(z.object({ reason: z.string().min(10).max(2000) })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { deal } = await raiseDispute({
        ...actorOf(req),
        dealId: req.params.id as string,
        reason: (req.body as { reason: string }).reason,
      });
      res.json({ dealId: deal.id, status: deal.status });
    } catch (err) {
      next(err);
    }
  },
);

dealsRouter.post(
  '/deals/:id/review',
  ...bothParties,
  validateParams(idParam),
  validateBody(
    z.object({ rating: z.number().int().min(1).max(5), text: z.string().max(2000).default('') }),
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as { rating: number; text: string };
      const actor = actorOf(req);

      const review = await createReview({
        userId: req.user!.id,
        role: actor.userRole,
        ...('brandProfileId' in actor ? { brandProfileId: actor.brandProfileId } : {}),
        ...('creatorProfileId' in actor ? { creatorProfileId: actor.creatorProfileId } : {}),
        dealId: req.params.id as string,
        rating: body.rating,
        text: body.text,
      });

      res.status(201).json({ id: review.id, rating: review.rating });
    } catch (err) {
      next(err);
    }
  },
);
