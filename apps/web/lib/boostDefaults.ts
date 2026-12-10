import type { Tier } from "./creatorsData";

/**
 * Seed values for the BoostConfig singleton — PRD Section 6.1.
 *
 * Display only. The live values are admin-editable and read from the API; these
 * exist so the admin console can render before that endpoint lands in Sprint 6.
 */
export const DEFAULT_TIER_WEIGHTS: Record<Tier, number> = {
  nano: 1.6,
  micro: 1.4,
  mid: 1.0,
  macro: 0.85,
  mega: 0.7,
};
