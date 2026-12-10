/** Typed application errors. Every one carries the HTTP status it should produce. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    Error.captureStackTrace?.(this, new.target);
  }
}

export class ValidationError extends AppError {
  constructor(details: unknown) {
    super('Request validation failed', 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have access to this resource') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
  }
}

export class InsufficientCreditsError extends AppError {
  constructor() {
    super('Not enough credits to send this proposal', 402, 'INSUFFICIENT_CREDITS');
  }
}

/** Thread is not unlocked for chat — CLAUDE.md Section 6.5. */
export class ThreadLockedError extends ForbiddenError {
  constructor() {
    super('This conversation is not open yet');
  }
}

/** An upstream provider (Instagram, YouTube, Razorpay) failed us, not the caller. */
export class BadGatewayError extends AppError {
  constructor(message: string) {
    super(message, 502, 'UPSTREAM_ERROR');
  }
}

export class NotImplementedError extends AppError {
  constructor(sprint: string) {
    super(`Not implemented yet — scheduled for ${sprint}`, 501, 'NOT_IMPLEMENTED');
  }
}

/** V2 error codes — master plan Section 12. */
export class FeatureDisabledError extends AppError {
  constructor(feature: string) {
    super(`${feature} is not available on this platform`, 403, 'FEATURE_DISABLED');
  }
}

export class RequestExpiredError extends AppError {
  constructor() {
    super('This request has expired and can no longer be accepted', 409, 'REQUEST_EXPIRED');
  }
}

export class DuplicatePendingError extends AppError {
  constructor() {
    super(
      'You already have a pending request with this creator. Wait for a response or withdraw it first.',
      409,
      'DUPLICATE_PENDING',
    );
  }
}

export class IdempotencyConflictError extends AppError {
  constructor() {
    super(
      'This Idempotency-Key was already used for a different request',
      409,
      'IDEMPOTENCY_CONFLICT',
    );
  }
}

/** A capability that needs credentials the operator has not configured yet. */
export class NotConfiguredError extends AppError {
  constructor(what: string) {
    super(`${what} is not set up yet. Please try again later.`, 503, 'NOT_CONFIGURED');
  }
}
