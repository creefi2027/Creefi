import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { corsOrigins, env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { apiRouter } from './routes';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  // Behind a load balancer this is what makes req.ip the real client address,
  // which the auth limiter keys on.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: corsOrigins(env()), credentials: true }));
  /*
   * Keep the raw body for webhook signature verification. JSON.parse followed
   * by JSON.stringify does not round-trip byte-for-byte — key order, spacing and
   * number formatting can all shift — and a re-serialised body produces a
   * different HMAC than the one Razorpay signed.
   */
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        if (req.url?.startsWith('/api/payments/webhook')) {
          (req as typeof req & { rawBody?: string }).rawBody = buf.toString('utf8');
        }
      },
    }),
  );

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
