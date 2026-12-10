import { Router } from 'express';
import { adminRouter } from './admin.routes';
import { authRouter } from './auth.routes';
import { brandRouter } from './brand.routes';
import { portalRouter } from './portal.routes';
import { chatRouter } from './chat.routes';
import { creatorRouter } from './creator.routes';
import { creatorsRouter } from './creators.routes';
import { dealsRouter } from './deals.routes';
import { paymentsRouter } from './payments.routes';
import { publicFeatures } from '../config/features';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'creefi-api' });
});

// Non-sensitive feature switches so the web app renders the right flow.
apiRouter.get('/features', (_req, res) => {
  res.json(publicFeatures());
});

apiRouter.use('/auth', authRouter);

// Public creator discovery — Sprint 2. Reads through services/contactVisibility,
// never CreatorProfile directly.
apiRouter.use('/', creatorsRouter);

// Mounted at the API root so paths match Section 5 exactly (/api/proposals,
// /api/profile, ...). Guards are attached per route inside each router, so a
// path one router does not define falls through cleanly to the next.
apiRouter.use('/', portalRouter);
apiRouter.use('/', brandRouter);
apiRouter.use('/', creatorRouter);
apiRouter.use('/', chatRouter);
apiRouter.use('/', paymentsRouter);
apiRouter.use('/', dealsRouter);
apiRouter.use('/admin', adminRouter);
