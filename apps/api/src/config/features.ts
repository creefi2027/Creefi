import { z } from 'zod';
import type { FeatureFlags } from '@creefi/shared-types';

/**
 * Feature flags for rules the founder decided on 2026-12-11 (docs/DECISIONS.md,
 * Q1–Q6). Defaults are the ADOPTED behaviour; a flag can still be set to its
 * old value in an environment as a rollback switch, never as a product choice.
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
  /** ADR-0002 / D02 (adopted Q3): reserve on send, consume only on accept, release otherwise. */
  FEATURE_PROTECTED_CREDITS: bool(true),
  /** D07 (adopted Q4): contact is shared only by an explicit creator act, every tier. */
  FEATURE_AUTO_SHARE: bool(false),
  /** D14 (adopted Q4): no escrow at launch, pending legal/provider review. */
  FEATURE_ESCROW: bool(false),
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
