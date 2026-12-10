import type { SocialPlatform } from '@creefi/shared-types';
import { env } from '../config/env';
import { NotConfiguredError } from '../lib/errors';

/**
 * Provider authorize URLs for the creator OAuth connect (PRD 7.3).
 *
 * Read-only scopes only: Creefi needs the follower count and handle to derive
 * the tier (Rule 12) and nothing else — no posting, no messages.
 *   Instagram — "Instagram API with Instagram Login" (professional accounts),
 *               scope instagram_business_basic. The Basic Display API this
 *               replaced was shut down by Meta in December 2024.
 *   YouTube   — Google OAuth, scope youtube.readonly; needs its own client
 *               pair (YOUTUBE_CLIENT_ID / _SECRET), separate from the API key.
 */
export function authorizeUrl(platform: SocialPlatform, redirectUri: string, state: string): string {
  if (platform === 'instagram') {
    const url = new URL('https://www.instagram.com/oauth/authorize');
    url.search = new URLSearchParams({
      client_id: env().INSTAGRAM_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'instagram_business_basic',
      state,
    }).toString();
    return url.toString();
  }

  const clientId = process.env.YOUTUBE_CLIENT_ID;
  if (!clientId) throw new NotConfiguredError('YouTube connection');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/youtube.readonly',
    access_type: 'online',
    include_granted_scopes: 'true',
    prompt: 'consent',
    state,
  }).toString();
  return url.toString();
}
