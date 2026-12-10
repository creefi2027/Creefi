import "server-only";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface FeatureFlags {
  protectedCredits: boolean;
  autoShare: boolean;
  escrow: boolean;
  creatorOutreach: boolean;
  responseWindowHours: number;
}

/** V1 behaviour — what the UI assumes if the API cannot be reached. */
const V1_DEFAULTS: FeatureFlags = {
  protectedCredits: false,
  autoShare: true,
  escrow: true,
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
    if (!res.ok) return V1_DEFAULTS;
    return (await res.json()) as FeatureFlags;
  } catch {
    return V1_DEFAULTS;
  }
}
