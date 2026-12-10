import type { SocialPlatform } from '@creefi/shared-types';

/**
 * What a provider returns after an OAuth exchange.
 *
 * Everything here is read from the provider's API with the creator's own token.
 * None of it is accepted from the client (Rule 12) — a creator cannot type a
 * follower count and cannot type a tier.
 */
export interface SocialAccountSnapshot {
  platform: SocialPlatform;
  /** Gated field. Stored with select:false, revealed only through ContactReveal. */
  handle: string;
  followerCount: number;
  /** 0–100. Absent when the provider gives us nothing to compute it from. */
  engagementRate?: number;
}

export interface SocialProvider {
  readonly platform: SocialPlatform;
  /**
   * Exchanges an authorization code for a token, then reads the account.
   * Throws SocialProviderError on any failure — the caller must not persist
   * a partial snapshot.
   */
  fetchSnapshot(code: string, redirectUri: string): Promise<SocialAccountSnapshot>;
  /** Re-reads follower count for the scheduled refresh, using a stored token. */
  refreshSnapshot?(accessToken: string): Promise<SocialAccountSnapshot>;
}

export class SocialProviderError extends Error {
  constructor(
    readonly platform: string,
    message: string,
    override readonly cause?: unknown,
  ) {
    super(`${platform}: ${message}`);
    this.name = 'SocialProviderError';
  }
}
