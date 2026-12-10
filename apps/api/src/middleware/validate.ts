import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';
import { ValidationError } from '../lib/errors';

type Source = 'body' | 'query' | 'params';

/**
 * Zod gate — CLAUDE.md Rule 6. Nothing unvalidated reaches a service or model.
 *
 * The parsed result replaces the raw input, so downstream handlers read coerced,
 * stripped values. Unknown keys are dropped by Zod's default object behaviour;
 * schemas marked .strict() reject them outright instead.
 */
export function validate(schema: ZodSchema, source: Source = 'body') {
  return function validateGuard(req: Request, _res: Response, next: NextFunction): void {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      next(
        new ValidationError(
          result.error.issues.map((issue) => ({
            field: issue.path.join('.') || source,
            message: issue.message,
          })),
        ),
      );
      return;
    }

    // req.query and req.params are getter-only in Express 5; assigning via
    // defineProperty keeps this working across both major versions.
    Object.defineProperty(req, source, { value: result.data, writable: true, configurable: true });
    next();
  };
}

export const validateBody = (schema: ZodSchema) => validate(schema, 'body');
export const validateQuery = (schema: ZodSchema) => validate(schema, 'query');
export const validateParams = (schema: ZodSchema) => validate(schema, 'params');
