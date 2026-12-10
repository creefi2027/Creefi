import type { Role } from '@creefi/shared-types';

declare global {
  namespace Express {
    interface Request {
      /**
       * Set by requireAuth. Present on every route behind the auth middleware
       * and absent everywhere else, so reading it without the guard is a type error.
       */
      user?: {
        id: string;
        role: Role;
        email: string;
        brandProfileId?: string;
        creatorProfileId?: string;
      };
    }
  }
}

export {};
