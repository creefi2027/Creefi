import { env } from '../../config/env';
import { SocialProviderError, type SocialAccountSnapshot, type SocialProvider } from './types';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const CHANNELS_URL = 'https://www.googleapis.com/youtube/v3/channels';

interface TokenResponse {
  access_token?: string;
  error_description?: string;
}

interface ChannelsResponse {
  items?: Array<{
    id?: string;
    snippet?: { title?: string; customUrl?: string };
    statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string };
  }>;
}

/**
 * YouTube Data API via creator OAuth.
 *
 * Google's token endpoint needs a client id/secret pair. Creefi's env only
 * carries YOUTUBE_DATA_API_KEY today, so the exchange reuses the Instagram
 * client credentials slot only if a dedicated pair is configured; otherwise it
 * fails loudly rather than silently returning a zero follower count, which
 * would quietly demote a creator's tier.
 */
export const youtubeProvider: SocialProvider = {
  platform: 'youtube',

  async fetchSnapshot(code: string, redirectUri: string): Promise<SocialAccountSnapshot> {
    const config = env();

    const clientId = process.env.YOUTUBE_CLIENT_ID;
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new SocialProviderError(
        'youtube',
        'YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET must be configured before creators can connect YouTube',
      );
    }

    const tokenRes = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code,
      }),
    });

    if (!tokenRes.ok) {
      throw new SocialProviderError('youtube', `token exchange failed (${tokenRes.status})`);
    }

    const token = (await tokenRes.json()) as TokenResponse;
    if (!token.access_token) {
      throw new SocialProviderError('youtube', token.error_description ?? 'no access token returned');
    }

    const url = `${CHANNELS_URL}?part=snippet,statistics&mine=true&key=${encodeURIComponent(
      config.YOUTUBE_DATA_API_KEY,
    )}`;
    const channelRes = await fetch(url, {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });

    if (!channelRes.ok) {
      throw new SocialProviderError('youtube', `channel read failed (${channelRes.status})`);
    }

    const body = (await channelRes.json()) as ChannelsResponse;
    const channel = body.items?.[0];
    if (!channel?.snippet?.title || channel.statistics?.subscriberCount === undefined) {
      throw new SocialProviderError('youtube', 'channel response missing title or subscriber count');
    }

    const subscribers = Number.parseInt(channel.statistics.subscriberCount, 10);
    if (!Number.isFinite(subscribers)) {
      throw new SocialProviderError('youtube', 'subscriber count was not a number');
    }

    return {
      platform: 'youtube',
      handle: channel.snippet.customUrl ?? channel.snippet.title,
      followerCount: Math.max(0, subscribers),
    };
  },
};
