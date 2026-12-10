import { z } from 'zod';
import type { FeatureFlags } from '@creefi/shared-types';

/**
 * Feature flags for V2 behaviour that contradicts the binding V1 rulebook.
 *
 * Every default is the V1 behaviour: nothing changes for a deployment until the
 * founder adopts the matching decision (docs/DECISIONS.md) and the flag is set.
 * Local development turns the V2 set on (apps/api/.env).
 *
 * Read from process.env on every call rather than cached, so tests can switch a
 * flag without reloading modules. Parsing a handful of strings is negligible.
 */
const bool = (fallback: boolean) =>
  z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? fallback : v === 'true'));

const schema = z.object({
  /** ADR-0002 / D02: reserve on send, consume on accept/counter, release otherwise. */
  FEATURE_PROTECTED_CREDITS: bool(false),
  /** D07: V1 lets nano/micro creators auto-share on accept. V2 proposes off. */
  FEATURE_AUTO_SHARE: bool(true),
  /** D14: V1 ships optional escrow. V2 defers it pending legal/provider review. */
  FEATURE_ESCROW: bool(true),
  /** D03: V1 lets a creator open a chat with any brand. V2 proposes mutual opt-in. */
  FEATURE_CREATOR_OUTREACH: bool(true),
  /** V2 Section 2.3: pending requests lapse after 72 h. */
  PROPOSAL_RESPONSE_WINDOW_HOURS: z.coerce.number().int().min(1).max(720).default(72),
});

export interface Features {
  protectedCredits: boolean;
  autoShare: boolean;
  escrow: boolean;
  creatorOutreach: boolean;
  responseWindowHours: number;
}

export function features(source: NodeJS.ProcessEnv = process.env): Features {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid feature flag configuration:\n  ${lines.join('\n  ')}`);
  }
  const f = parsed.data;
  return {
    protectedCredits: f.FEATURE_PROTECTED_CREDITS,
    autoShare: f.FEATURE_AUTO_SHARE,
    escrow: f.FEATURE_ESCROW,
    creatorOutreach: f.FEATURE_CREATOR_OUTREACH,
    responseWindowHours: f.PROPOSAL_RESPONSE_WINDOW_HOURS,
  };
}

/** Public, non-sensitive view for GET /api/features. */
export const publicFeatures = (): FeatureFlags => {
  // Copied field by field so a future internal flag never becomes public by accident.
  const f = features();
  return {
    protectedCredits: f.protectedCredits,
    autoShare: f.autoShare,
    escrow: f.escrow,
    creatorOutreach: f.creatorOutreach,
    responseWindowHours: f.responseWindowHours,
  };
};
