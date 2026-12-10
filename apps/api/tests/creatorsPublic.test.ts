import type { Server } from 'node:http';
import { Types } from 'mongoose';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv, serveLocal } from './setup';
import { makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Public directory — Sprint 2, CLAUDE.md Section 5.
 *
 * The confidentiality assertions here are the ones Section 10 calls
 * non-negotiable, applied to a real HTTP endpoint rather than a service call:
 * no shape of request to a creator-facing route yields a contact field.
 */

let app: Server;
let brand: TestActor;
let creator: TestActor;

let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let ContactReveal: typeof import('../src/models/ContactReveal').ContactReveal;
let Proposal: typeof import('../src/models/Proposal').Proposal;

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
  ({ ContactReveal } = await import('../src/models/ContactReveal'));
  ({ Proposal } = await import('../src/models/Proposal'));
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  creator = await makeCreator();
});

// A fresh userId each time — CreatorProfile.userId is uniquely indexed, so
// reusing the fixture's would collide rather than create a second creator.
const seedCreator = (overrides: Record<string, unknown>) =>
  CreatorProfile.create({
    userId: new Types.ObjectId(),
    displayName: 'Seeded Creator',
    bio: 'A bio',
    tier: 'nano',
    followerCount: 5_000,
    categories: ['food-restaurants'],
    phone: '+91 90000 00000',
    email: 'seeded@creator.test',
    socialAccounts: [
      { platform: 'instagram', handle: '@seeded', followerCount: 5_000, connectedAt: new Date() },
    ],
    ...overrides,
  });

describe('GET /api/creators', () => {
  it('is open without auth — browsing is free', async () => {
    const res = await request(app).get('/api/creators');
    expect(res.status).toBe(200);
    expect(res.body.creators).toHaveLength(1);
  });

  it('never returns a contact field, for any creator', async () => {
    const res = await request(app).get('/api/creators');
    expect(res.status).toBe(200);
    for (const c of res.body.creators) expect(c.contact).toBeNull();

    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain('98301');
    expect(raw).not.toContain('private@creator.test');
    expect(raw).not.toContain('secret.handle');
  });

  it('returns platform names but never handles', async () => {
    const res = await request(app).get('/api/creators');
    expect(res.body.creators[0].platforms).toEqual(['Instagram']);
    expect(JSON.stringify(res.body)).not.toContain('@secret');
  });

  it('still returns contact: null for a brand holding a granted reveal elsewhere', async () => {
    const proposal = await Proposal.create({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: 'A brief long enough to satisfy validation.',
      status: 'accepted',
    });
    await ContactReveal.create({
      proposalId: proposal._id,
      creatorId: creator.profileId,
      brandId: brand.profileId,
      method: 'manual',
      sharedFields: ['phone', 'email'],
    });

    const res = await request(app).get('/api/creators').set('Authorization', brand.auth);
    expect(res.status).toBe(200);
    expect(res.body.creators[0].contact).toBeNull();
    expect(JSON.stringify(res.body)).not.toContain('98301');
  });

  it('filters by tier', async () => {
    await seedCreator({ tier: 'mega', displayName: 'Big Name', followerCount: 2_000_000 });
    const res = await request(app).get('/api/creators?tier=mega');
    expect(res.body.creators).toHaveLength(1);
    expect(res.body.creators[0].displayName).toBe('Big Name');
  });

  it('filters by category', async () => {
    await seedCreator({ categories: ['gaming'], displayName: 'Gamer' });
    const res = await request(app).get('/api/creators?category=gaming');
    expect(res.body.creators).toHaveLength(1);
    expect(res.body.creators[0].displayName).toBe('Gamer');
  });

  it('filters by barterOpen', async () => {
    await seedCreator({ barterOpen: true, displayName: 'Barter Friendly' });
    const res = await request(app).get('/api/creators?barterOpen=true');
    expect(res.body.creators).toHaveLength(1);
    expect(res.body.creators[0].displayName).toBe('Barter Friendly');
  });

  it('searches name, bio and city but not gated fields', async () => {
    await seedCreator({ displayName: 'Findable Person', city: 'Howrah' });

    const byName = await request(app).get('/api/creators?q=Findable');
    expect(byName.body.creators).toHaveLength(1);

    const byCity = await request(app).get('/api/creators?q=Howrah');
    expect(byCity.body.creators).toHaveLength(1);

    // Searching a phone number must never find anyone.
    const byPhone = await request(app).get('/api/creators?q=90000');
    expect(byPhone.body.creators).toHaveLength(0);

    const byEmail = await request(app).get('/api/creators?q=seeded@creator.test');
    expect(byEmail.body.creators).toHaveLength(0);
  });

  it('paginates', async () => {
    for (let i = 0; i < 5; i += 1) await seedCreator({ displayName: `Creator ${i}` });

    const res = await request(app).get('/api/creators?page=1&limit=2');
    expect(res.body.creators).toHaveLength(2);
    expect(res.body.total).toBe(6);
    expect(res.body.totalPages).toBe(3);
  });

  it('rejects a bad tier with a field-level 400', async () => {
    const res = await request(app).get('/api/creators?tier=enormous');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('tier');
  });

  it('caps limit so a caller cannot ask for the whole table', async () => {
    const res = await request(app).get('/api/creators?limit=5000');
    expect(res.status).toBe(400);
  });

  it('treats a regex metacharacter in q as literal text', async () => {
    const res = await request(app).get('/api/creators?q=.*');
    expect(res.status).toBe(200);
    expect(res.body.creators).toHaveLength(0);
  });
});

describe('GET /api/creators/:id', () => {
  it('returns the masked profile', async () => {
    const res = await request(app).get(`/api/creators/${creator.profileId}`);
    expect(res.status).toBe(200);
    expect(res.body.creator.displayName).toBe('Test Creator');
    expect(res.body.creator.contact).toBeNull();
  });

  it('carries no gated value in the payload', async () => {
    const res = await request(app).get(`/api/creators/${creator.profileId}`);
    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain('98301');
    expect(raw).not.toContain('private@creator.test');
    expect(raw).not.toContain('secret.handle');
    expect(raw).not.toContain('payoutDetails');
  });

  it('returns contact: null even for a brand with a granted reveal', async () => {
    const proposal = await Proposal.create({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: 'A brief long enough to satisfy validation.',
      status: 'accepted',
    });
    await ContactReveal.create({
      proposalId: proposal._id,
      creatorId: creator.profileId,
      brandId: brand.profileId,
      method: 'auto',
      sharedFields: ['phone'],
    });

    const res = await request(app)
      .get(`/api/creators/${creator.profileId}`)
      .set('Authorization', brand.auth);

    // Section 5: "No contact fields ever, regardless of auth state here."
    expect(res.body.creator.contact).toBeNull();
    expect(JSON.stringify(res.body)).not.toContain('98301');
  });

  it('404s an unknown id', async () => {
    const res = await request(app).get('/api/creators/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });

  it('400s a malformed id rather than reaching the database', async () => {
    const res = await request(app).get('/api/creators/not-an-objectid');
    expect(res.status).toBe(400);
  });
});
