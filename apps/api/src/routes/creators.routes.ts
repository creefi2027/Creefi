import { Router, type NextFunction, type Request, type Response } from 'express';
import { creatorSearchSchema, objectIdSchema, type CreatorSearchInput } from '@creefi/shared-types';
import { z } from 'zod';
import { validateParams, validateQuery } from '../middleware/validate';
import { NotFoundError } from '../lib/errors';
import { findPublicCreator, toPublicCreator } from '../services/contactVisibility';
import { searchPublicCreators } from '../services/creatorSearch';

/**
 * Public creator discovery — CLAUDE.md Section 5.
 *
 * No auth. That is the point: browsing is free (PRD 6.3), and because these
 * responses can never carry contact details, there is nothing here that being
 * signed in would unlock. A brand's granted reveals surface on the brand's own
 * proposal routes, not on a public profile.
 */
export const creatorsRouter = Router();

creatorsRouter.get(
  '/creators',
  validateQuery(creatorSearchSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await searchPublicCreators(req.query as unknown as CreatorSearchInput));
    } catch (err) {
      next(err);
    }
  },
);

creatorsRouter.get(
  '/creators/:id',
  validateParams(z.object({ id: objectIdSchema })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const doc = await findPublicCreator(req.params.id as string);
      if (!doc) throw new NotFoundError('Creator not found');

      // contact stays null here for every caller, signed in or not — Section 5
      // says this route exposes no contact fields regardless of auth state.
      res.json({ creator: toPublicCreator(doc) });
    } catch (err) {
      next(err);
    }
  },
);
