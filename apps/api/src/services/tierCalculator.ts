import { calculateTier, type Tier } from '@creefi/shared-types';
import { CreatorProfile } from '../models/CreatorProfile';

export { calculateTier };
export type { Tier };

/**
 * Total followers across every connected account. Tier is a function of this
 * sum, never of a self-reported number (CLAUDE.md Rule 12).
 */
export function totalFollowers(accounts: readonly { followerCount: number }[]): number {
  return accounts.reduce((sum, a) => sum + Math.max(0, a.followerCount), 0);
}

export interface TierSyncResult {
  creatorId: string;
  followerCount: number;
  previousTier: Tier;
  tier: Tier;
  changed: boolean;
}

/**
 * Recomputes followerCount and tier from connected accounts and persists both.
 *
 * Runs on OAuth connect and on the scheduled refresh — never on a profile read
 * (CLAUDE.md Section 6.1). autoShareContact is force-disabled when a creator
 * grows out of the nano/micro band, so a profile cannot keep an auto-share
 * setting its tier is no longer allowed to hold (Section 2).
 */
export async function syncCreatorTier(creatorId: string): Promise<TierSyncResult> {
  const profile = await CreatorProfile.findById(creatorId).select(
    'socialAccounts tier followerCount autoShareContact',
  );
  if (!profile) throw new Error(`syncCreatorTier: no creator profile ${creatorId}`);

  const followerCount = totalFollowers(profile.socialAccounts);
  const previousTier = profile.tier;
  const tier = calculateTier(followerCount);

  profile.followerCount = followerCount;
  profile.tier = tier;

  if (profile.autoShareContact && tier !== 'nano' && tier !== 'micro') {
    profile.autoShareContact = false;
  }

  await profile.save();

  return { creatorId, followerCount, previousTier, tier, changed: previousTier !== tier };
}
