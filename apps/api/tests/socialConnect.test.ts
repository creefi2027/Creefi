import type { Server } from 'node:http';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv, useLegacyV1Flags, serveLocal } from './setup';
import { makeCreator, type TestActor } from './helpers';
import type { SocialAccountSnapshot } from '../src/services/socialProviders/types';

/**
 * OAuth connect and tier auto-calculation — Sprint 2.
 * Providers are stubbed: the contract under test is Creefi's, not Instagram's.
 */

let app: Server;
let creator: TestActor;

let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let providers: typeof import('../src/services/socialProviders');

const stubProvider = (platform: 'instagram' | 'youtube', snapshot: SocialAccountSnapshot) => {
  providers.setProviderForTesting(platform, {
    platform,
    fetchSnapshot: vi.fn().mockResolvedValue(snapshot),
  });
};

const failingProvider = (platform: 'instagram' | 'youtube', message: string) => {
  providers.setProviderForTesting(platform, {
    platform,
    fetchSnapshot: vi.fn().mockRejectedValue(new providers.SocialProviderError(platform, message)),
  });
};

const connect = (platform: string, token: string) =>
  request(app)
    .post('/api/social-accounts/connect')
    .set('Authorization', token)
    .send({ platform, code: 'a-valid-looking-auth-code', redirectUri: 'https://creefi.in/oauth' });

beforeAll(async () => {
  stubEnv();
  useLegacyV1Flags(); // covers the V1 rollback paths; adopted defaults: protectedCredits.test.ts
  await startTestDb();
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
  providers = await import('../src/services/socialProviders');
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  creator = await makeCreator();
});

afterEach(() => {
  providers.resetProviders();
});

describe('POST /api/social-accounts/connect', () => {
  it('stores the account and derives the tier from the follower count', async () => {
    stubProvider('instagram', {
      platform: 'instagram',
      handle: '@newly.connected',
      followerCount: 42_000,
    });

    const res = await connect('instagram', creator.auth);

    expect(res.status).toBe(201);
    expect(res.body.followerCount).toBe(42_000);
    expect(res.body.tier).toBe('micro');
    expect(res.body.tierChanged).toBe(true);
  });

  it('sums every connected account before deriving the tier', async () => {
    stubProvider('instagram', {
      platform: 'instagram',
      handle: '@ig',
      followerCount: 60_000,
    });
    stubProvider('youtube', { platform: 'youtube', handle: 'yt-channel', followerCount: 55_000 });

    await connect('instagram', creator.auth);
    const res = await connect('youtube', creator.auth);

    // 60,000 + 55,000 = 115,000 -> mid, which neither account reaches alone.
    expect(res.body.followerCount).toBe(115_000);
    expect(res.body.tier).toBe('mid');
  });

  it('reconnecting the same platform replaces rather than duplicates', async () => {
    stubProvider('instagram', { platform: 'instagram', handle: '@v1', followerCount: 5_000 });
    await connect('instagram', creator.auth);

    stubProvider('instagram', { platform: 'instagram', handle: '@v2', followerCount: 12_000 });
    const res = await connect('instagram', creator.auth);

    expect(res.body.followerCount).toBe(12_000);

    const profile = await CreatorProfile.findById(creator.profileId).select('+socialAccounts.handle');
    const instagram = profile!.socialAccounts.filter((a) => a.platform === 'instagram');
    expect(instagram).toHaveLength(1);
    expect(instagram[0]!.handle).toBe('@v2');
  });

  it('ignores any follower count or handle sent by the client', async () => {
    stubProvider('instagram', { platform: 'instagram', handle: '@real', followerCount: 8_000 });

    const res = await request(app)
      .post('/api/social-accounts/connect')
      .set('Authorization', creator.auth)
      .send({
        platform: 'instagram',
        code: 'a-valid-looking-auth-code',
        redirectUri: 'https://creefi.in/oauth',
        followerCount: 9_000_000,
        tier: 'mega',
        handle: '@fake',
      });

    // Rule 12: the provider's numbers win, and the client's are simply not read.
    expect(res.status).toBe(201);
    expect(res.body.followerCount).toBe(8_000);
    expect(res.body.tier).toBe('nano');
  });

  it('writes nothing when the provider fails', async () => {
    failingProvider('instagram', 'token exchange failed (400)');

    const res = await connect('instagram', creator.auth);
    expect(res.status).toBe(502);

    const profile = await CreatorProfile.findById(creator.profileId);
    // The account the fixture started with is untouched; nothing was appended.
    expect(profile!.socialAccounts).toHaveLength(1);
    expect(profile!.tier).toBe('nano');
  });

  it('rejects an unknown platform', async () => {
    const res = await connect('tiktok', creator.auth);
    expect(res.status).toBe(400);
  });

  it('rejects a missing authorization code', async () => {
    const res = await request(app)
      .post('/api/social-accounts/connect')
      .set('Authorization', creator.auth)
      .send({ platform: 'instagram', redirectUri: 'https://creefi.in/oauth' });
    expect(res.status).toBe(400);
  });
});

describe('auto-share follows the derived tier', () => {
  it('is switched off when a creator grows past micro', async () => {
    await CreatorProfile.findByIdAndUpdate(creator.profileId, { autoShareContact: true });

    stubProvider('instagram', {
      platform: 'instagram',
      handle: '@grown',
      followerCount: 250_000,
    });
    const res = await connect('instagram', creator.auth);

    expect(res.body.tier).toBe('mid');

    // Section 2: mid-tier creators may not hold auto-share. Growing out of the
    // band has to revoke it, or the setting outlives its own precondition.
    const profile = await CreatorProfile.findById(creator.profileId);
    expect(profile!.autoShareContact).toBe(false);
  });

  it('is left alone while the creator stays inside the band', async () => {
    await CreatorProfile.findByIdAndUpdate(creator.profileId, { autoShareContact: true });

    stubProvider('instagram', { platform: 'instagram', handle: '@still', followerCount: 40_000 });
    const res = await connect('instagram', creator.auth);

    expect(res.body.tier).toBe('micro');
    const profile = await CreatorProfile.findById(creator.profileId);
    expect(profile!.autoShareContact).toBe(true);
  });
});

describe('DELETE /api/social-accounts/:platform', () => {
  it('re-derives the tier downward from what remains', async () => {
    stubProvider('instagram', { platform: 'instagram', handle: '@ig', followerCount: 400_000 });
    stubProvider('youtube', { platform: 'youtube', handle: 'yt', followerCount: 5_000 });

    await connect('instagram', creator.auth);
    await connect('youtube', creator.auth);

    const res = await request(app)
      .delete('/api/social-accounts/instagram')
      .set('Authorization', creator.auth);

    expect(res.status).toBe(200);
    expect(res.body.tier).toBe('nano');
    expect(res.body.followerCount).toBe(5_000);
  });
});

describe('GET /api/profile', () => {
  it('returns the creator their own contact values', async () => {
    const res = await request(app).get('/api/profile').set('Authorization', creator.auth);

    expect(res.status).toBe(200);
    expect(res.body.profile.phone).toBe('+91 98301 00000');
    expect(res.body.profile.email).toBe('private@creator.test');
    expect(res.body.profile.socialAccounts[0].handle).toBe('@secret.handle');
  });

  it('reports whether auto-share is available for the current tier', async () => {
    const res = await request(app).get('/api/profile').set('Authorization', creator.auth);
    expect(res.body.profile.autoShareAllowed).toBe(true);

    await CreatorProfile.findByIdAndUpdate(creator.profileId, { tier: 'macro' });
    const after = await request(app).get('/api/profile').set('Authorization', creator.auth);
    expect(after.body.profile.autoShareAllowed).toBe(false);
  });

  it('is scoped to self — a second creator sees only their own record', async () => {
    const other = await makeCreator({ phone: '+91 91111 11111' });
    const res = await request(app).get('/api/profile').set('Authorization', other.auth);

    expect(res.body.profile.id).toBe(other.profileId);
    expect(res.body.profile.phone).toBe('+91 91111 11111');
  });
});
