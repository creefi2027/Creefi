import type { SocialPlatform } from '@creefi/shared-types';
import { NotFoundError } from '../lib/errors';
import { CreatorProfile } from '../models/CreatorProfile';
import { getProvider } from './socialProviders';
import { syncCreatorTier, type TierSyncResult } from './tierCalculator';

/**
 * Connects (or reconnects) a social account and recalculates the tier.
 *
 * Order matters. The provider is called first: if the exchange fails, nothing
 * is written and the creator's existing tier is untouched. Only a complete,
 * verified snapshot reaches the database.
 */
export async function connectSocialAccount(
  creatorProfileId: string,
  platform: SocialPlatform,
  code: string,
  redirectUri: string,
): Promise<TierSyncResult> {
  const snapshot = await getProvider(platform).fetchSnapshot(code, redirectUri);

  /*
   * Additive projection only. socialAccounts.handle is select:false so it must
   * be asked back explicitly, but naming any ordinary field alongside it would
   * turn this into an inclusive projection and drop `platform` — which is what
   * the replace-vs-append check below matches on.
   */
  const profile = await CreatorProfile.findById(creatorProfileId).select('+socialAccounts.handle');
  if (!profile) throw new NotFoundError('Creator profile not found');

  const existing = profile.socialAccounts.findIndex((a) => a.platform === platform);
  const entry = {
    platform: snapshot.platform,
    handle: snapshot.handle,
    followerCount: snapshot.followerCount,
    connectedAt: new Date(),
  };

  if (existing >= 0) {
    profile.socialAccounts.splice(existing, 1, entry);
  } else {
    profile.socialAccounts.push(entry);
  }

  if (typeof snapshot.engagementRate === 'number') {
    profile.engagementRate = snapshot.engagementRate;
  }

  await profile.save();

  // Tier is derived from the accounts we just wrote, never from a client value.
  return syncCreatorTier(creatorProfileId);
}

/**
 * Disconnects a platform and re-derives the tier from what remains.
 *
 * A creator who unplugs their largest account drops tier, which can also strip
 * their eligibility for auto-share. syncCreatorTier handles that consequence so
 * it cannot be forgotten here.
 */
export async function disconnectSocialAccount(
  creatorProfileId: string,
  platform: SocialPlatform,
): Promise<TierSyncResult> {
  const profile = await CreatorProfile.findById(creatorProfileId).select('socialAccounts');
  if (!profile) throw new NotFoundError('Creator profile not found');

  profile.socialAccounts = profile.socialAccounts.filter(
    (a) => a.platform !== platform,
  ) as typeof profile.socialAccounts;

  await profile.save();
  return syncCreatorTier(creatorProfileId);
}
