import type { NextFunction, Request, Response } from 'express';
import { AppError, NotFoundError } from '../lib/errors';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`No route matches ${req.method} ${req.path}`));
}

/**
 * Terminal error handler. Internal failures never leak their message to the
 * client — an unhandled Mongo or driver error can carry connection strings and
 * document contents.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
    return;
  }

  // Duplicate key from a unique index — surfaces as a 409 rather than a 500.
  if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
    res.status(409).json({
      error: { code: 'CONFLICT', message: 'That record already exists' },
    });
    return;
  }

  // eslint-disable-next-line no-console -- last-resort visibility for unexpected failures
  console.error('[unhandled]', err);

  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
}
