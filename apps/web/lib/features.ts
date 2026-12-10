import "server-only";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface FeatureFlags {
  protectedCredits: boolean;
  autoShare: boolean;
  escrow: boolean;
  creatorOutreach: boolean;
  responseWindowHours: number;
}

/**
 * The adopted launch switches (founder decisions Q3/Q4, 2026-12-11) — what the
 * UI assumes if the API cannot be reached, matching the API's own defaults.
 */
const LAUNCH_DEFAULTS: FeatureFlags = {
  protectedCredits: true,
  autoShare: false,
  escrow: false,
  creatorOutreach: true,
  responseWindowHours: 72,
};

/**
 * Platform switches from GET /api/features. The API stays the authority: a
 * stale flag here can only change copy and which buttons show, never what the
 * server lets happen.
 */
export async function getFeatures(): Promise<FeatureFlags> {
  try {
    const res = await fetch(`${BASE}/api/features`, { next: { revalidate: 30 } });
    if (!res.ok) return LAUNCH_DEFAULTS;
    return (await res.json()) as FeatureFlags;
  } catch {
    return LAUNCH_DEFAULTS;
  }
}
