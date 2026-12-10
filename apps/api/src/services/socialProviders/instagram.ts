import { env } from '../../config/env';
import { SocialProviderError, type SocialAccountSnapshot, type SocialProvider } from './types';

const TOKEN_URL = 'https://api.instagram.com/oauth/access_token';
const GRAPH_URL = 'https://graph.instagram.com/me';

interface TokenResponse {
  access_token?: string;
  user_id?: string;
  error_message?: string;
}

interface ProfileResponse {
  id?: string;
  username?: string;
  followers_count?: number;
  media_count?: number;
}

/**
 * Instagram Graph API via creator-initiated OAuth — PRD Section 12.
 * Creefi never scrapes; the creator authorises the read and can revoke it.
 */
export const instagramProvider: SocialProvider = {
  platform: 'instagram',

  async fetchSnapshot(code: string, redirectUri: string): Promise<SocialAccountSnapshot> {
    const config = env();

    const tokenRes = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: config.INSTAGRAM_CLIENT_ID,
        client_secret: config.INSTAGRAM_CLIENT_SECRET,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code,
      }),
    });

    if (!tokenRes.ok) {
      throw new SocialProviderError('instagram', `token exchange failed (${tokenRes.status})`);
    }

    const token = (await tokenRes.json()) as TokenResponse;
    if (!token.access_token) {
      throw new SocialProviderError('instagram', token.error_message ?? 'no access token returned');
    }

    const fields = 'id,username,followers_count,media_count';
    const profileRes = await fetch(
      `${GRAPH_URL}?fields=${fields}&access_token=${encodeURIComponent(token.access_token)}`,
    );

    if (!profileRes.ok) {
      throw new SocialProviderError('instagram', `profile read failed (${profileRes.status})`);
    }

    const profile = (await profileRes.json()) as ProfileResponse;
    if (!profile.username || typeof profile.followers_count !== 'number') {
      throw new SocialProviderError('instagram', 'profile response missing username or follower count');
    }

    return {
      platform: 'instagram',
      handle: `@${profile.username}`,
      followerCount: Math.max(0, profile.followers_count),
    };
  },
};
