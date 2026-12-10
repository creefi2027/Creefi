import type { Server } from 'node:http';
import { Types } from 'mongoose';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_TIER_WEIGHTS } from '@creefi/shared-types';
import { clearDb, startTestDb, stopTestDb, stubEnv, useLegacyV1Flags, serveLocal } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Sprint 6 — Trust. CLAUDE.md Sections 5 and 6.2, PRD 6.6 and 6.8.
 */

let app: Server;
let admin: TestActor;
let brand: TestActor;
let creator: TestActor;

let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let VerificationRequest: typeof import('../src/models/VerificationRequest').VerificationRequest;
let AuditLog: typeof import('../src/models/AuditLog').AuditLog;
let BoostConfig: typeof import('../src/models/BoostConfig').BoostConfig;
let boostRanker: typeof import('../src/services/boostRanker');

beforeAll(async () => {
  stubEnv();
  useLegacyV1Flags(); // covers the V1 rollback paths; adopted defaults: protectedCredits.test.ts
  await startTestDb();
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
  ({ VerificationRequest } = await import('../src/models/VerificationRequest'));
  ({ AuditLog } = await import('../src/models/AuditLog'));
  ({ BoostConfig } = await import('../src/models/BoostConfig'));
  boostRanker = await import('../src/services/boostRanker');
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  admin = await makeAdmin();
  brand = await makeBrand();
  creator = await makeCreator();
});

const seedCreator = (overrides: Record<string, unknown>) =>
  CreatorProfile.create({
    userId: new Types.ObjectId(),
    displayName: 'Seeded',
    tier: 'nano',
    followerCount: 5_000,
    engagementRate: 0,
    responseScore: 0,
    dealCompletionRate: 0,
    ...overrides,
  });

/* ----------------------------------------------------------- boost maths ---- */

describe('boost scoring — Section 6.2', () => {
  it('applies the documented formula', async () => {
    const config = await boostRanker.getBoostConfig();

    const score = boostRanker.scoreCreator(
      { tier: 'nano', engagementRate: 10, responseScore: 1, dealCompletionRate: 1 },
      config,
    );

    // 1.6 × (0.5 × 0.5 + 0.3 × 1 + 0.2 × 1) = 1.6 × 0.75 = 1.2
    expect(score).toBeCloseTo(1.2, 5);
  });

  it('weights a nano creator above a mega creator with identical quality', async () => {
    const config = await boostRanker.getBoostConfig();
    const quality = { engagementRate: 5, responseScore: 0.5, dealCompletionRate: 0.5 };

    const nano = boostRanker.scoreCreator({ tier: 'nano', ...quality }, config);
    const mega = boostRanker.scoreCreator({ tier: 'mega', ...quality }, config);

    expect(nano).toBeGreaterThan(mega);
    expect(nano / mega).toBeCloseTo(DEFAULT_TIER_WEIGHTS.nano / DEFAULT_TIER_WEIGHTS.mega, 5);
  });

  it('caps engagement so one outlier metric cannot dominate', () => {
    expect(boostRanker.normaliseEngagement(20)).toBe(1);
    expect(boostRanker.normaliseEngagement(500)).toBe(1);
    expect(boostRanker.normaliseEngagement(-5)).toBe(0);
  });

  it('seeds the singleton from the PRD weights when none exists', async () => {
    await BoostConfig.deleteMany({});
    const config = await boostRanker.getBoostConfig();

    expect(config.tierWeights.nano).toBe(1.6);
    expect(config.tierWeights.mega).toBe(0.7);
    expect(await BoostConfig.countDocuments({})).toBe(1);
  });
});

/* -------------------------------------------------------- boost in search ---- */

describe('boosted directory ranking', () => {
  it('surfaces a strong nano creator above a weak mega creator', async () => {
    await clearDb();
    await seedCreator({
      displayName: 'Nano Star',
      tier: 'nano',
      engagementRate: 12,
      responseScore: 0.9,
      dealCompletionRate: 0.8,
    });
    await seedCreator({
      displayName: 'Mega Quiet',
      tier: 'mega',
      followerCount: 4_000_000,
      engagementRate: 1.5,
      responseScore: 0.2,
      dealCompletionRate: 0.1,
    });

    const res = await request(app).get('/api/creators?sort=relevance');

    expect(res.status).toBe(200);
    expect(res.body.creators[0].displayName).toBe('Nano Star');
  });

  it('still lets an explicit sort override the boost', async () => {
    await clearDb();
    await seedCreator({ displayName: 'Nano Star', tier: 'nano', engagementRate: 12 });
    await seedCreator({ displayName: 'Mega Quiet', tier: 'mega', followerCount: 4_000_000 });

    const res = await request(app).get('/api/creators?sort=followers');
    expect(res.body.creators[0].displayName).toBe('Mega Quiet');
  });

  it('reorders when an admin changes the weights', async () => {
    await clearDb();
    admin = await makeAdmin();
    await seedCreator({ displayName: 'Nano Star', tier: 'nano', engagementRate: 12 });
    await seedCreator({
      displayName: 'Mega Quiet',
      tier: 'mega',
      followerCount: 4_000_000,
      engagementRate: 11,
    });

    const before = await request(app).get('/api/creators?sort=relevance');
    expect(before.body.creators[0].displayName).toBe('Nano Star');

    // Invert the ramp. Ranking reads the live config, so this must take effect
    // without a redeploy — that is the whole reason BoostConfig exists.
    await request(app)
      .patch('/api/admin/boost-config')
      .set('Authorization', admin.auth)
      .send({ tierWeights: { nano: 0.1, mega: 5 } });

    const after = await request(app).get('/api/creators?sort=relevance');
    expect(after.body.creators[0].displayName).toBe('Mega Quiet');
  });

  it('never leaks a gated field through the aggregation path', async () => {
    const res = await request(app).get('/api/creators?sort=relevance');
    const raw = JSON.stringify(res.body);

    // An aggregation is just another query — Section 2 applies to it too.
    expect(raw).not.toContain('98301');
    expect(raw).not.toContain('private@creator.test');
    expect(raw).not.toContain('secret.handle');
    for (const c of res.body.creators) expect(c.contact).toBeNull();
  });

  it('paginates without overlap under boost ordering', async () => {
    await clearDb();
    for (let i = 0; i < 6; i += 1) {
      await seedCreator({ displayName: `Creator ${i}`, engagementRate: i });
    }

    const first = await request(app).get('/api/creators?sort=relevance&page=1&limit=3');
    const second = await request(app).get('/api/creators?sort=relevance&page=2&limit=3');

    const ids = [...first.body.creators, ...second.body.creators].map((c) => c.id);
    expect(new Set(ids).size).toBe(6);
    expect(first.body.total).toBe(6);
  });
});

/* --------------------------------------------------------- verification ---- */

/** A tiny real PDF, uploaded through the KYC route; returns its storage key. */
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const uploadDoc = async (actor: TestActor = creator) => {
  const res = await request(app)
    .post('/api/verification/documents')
    .set('Authorization', actor.auth)
    .set('Content-Type', 'application/pdf')
    .set('X-File-Name', 'pan.pdf')
    .send(PDF);
  expect(res.status).toBe(201);
  return res.body.key as string;
};

describe('Pro Creator verification', () => {
  const apply = async (actor: TestActor = creator) =>
    request(app)
      .post('/api/verification')
      .set('Authorization', actor.auth)
      .send({ kycDocs: [await uploadDoc(actor)] });

  it('lets a creator apply and shows up in the admin queue', async () => {
    const applied = await apply();
    expect(applied.status).toBe(201);

    const queue = await request(app)
      .get('/api/admin/verification-queue')
      .set('Authorization', admin.auth);

    expect(queue.body.total).toBe(1);
    expect(queue.body.requests[0].creator.displayName).toBe('Test Creator');
  });

  it('never shows KYC documents in the queue', async () => {
    await apply();
    const queue = await request(app)
      .get('/api/admin/verification-queue')
      .set('Authorization', admin.auth);

    expect(JSON.stringify(queue.body)).not.toContain('s3://kyc');
    expect(queue.body.requests[0].kycDocCount).toBe(1);
  });

  it('grants the badge on approval and writes an audit entry', async () => {
    const applied = await apply();

    const res = await request(app)
      .post(`/api/admin/verification/${applied.body.id}/approve`)
      .set('Authorization', admin.auth)
      .send({ engagementAuditScore: 88, note: 'Engagement looks organic' });

    expect(res.status).toBe(200);
    expect(res.body.badgeGranted).toBe(true);

    const profile = await CreatorProfile.findById(creator.profileId);
    expect(profile!.verifiedBadge).toBe(true);

    const log = await AuditLog.findOne({ action: 'verification.approve' });
    expect(log).not.toBeNull();
    expect(log!.adminId.toString()).toBe(admin.userId);
  });

  it('grants no badge on rejection, and still logs it', async () => {
    const applied = await apply();

    await request(app)
      .post(`/api/admin/verification/${applied.body.id}/reject`)
      .set('Authorization', admin.auth)
      .send({ note: 'Follower pattern looks purchased' });

    const profile = await CreatorProfile.findById(creator.profileId);
    expect(profile!.verifiedBadge).toBe(false);
    expect(await AuditLog.countDocuments({ action: 'verification.reject' })).toBe(1);
  });

  it('refuses a second decision on the same request', async () => {
    const applied = await apply();
    await request(app)
      .post(`/api/admin/verification/${applied.body.id}/approve`)
      .set('Authorization', admin.auth)
      .send({});

    const again = await request(app)
      .post(`/api/admin/verification/${applied.body.id}/reject`)
      .set('Authorization', admin.auth)
      .send({});

    expect(again.status).toBe(409);
    const profile = await CreatorProfile.findById(creator.profileId);
    expect(profile!.verifiedBadge).toBe(true);
  });

  it('refuses a duplicate pending application', async () => {
    await apply();
    const again = await apply();
    expect(again.status).toBe(409);
    expect(await VerificationRequest.countDocuments({})).toBe(1);
  });

  it('refuses a brand or an anonymous caller at the admin queue', async () => {
    expect(
      (await request(app).get('/api/admin/verification-queue').set('Authorization', brand.auth))
        .status,
    ).toBe(403);
    expect((await request(app).get('/api/admin/verification-queue')).status).toBe(401);
  });
});

/* -------------------------------------------------------------- disputes ---- */

describe('dispute workspace', () => {
  let dealId: string;

  const setUpReleasedDeal = async (status: 'paid' | 'released' = 'paid') => {
    const { CreditWallet } = await import('../src/models/CreditWallet');
    const { Deal } = await import('../src/models/Deal');
    await CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: 5 } });

    const sent = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({
        creatorId: creator.profileId,
        briefText: 'A brief that is comfortably longer than twenty characters.',
      });
    await request(app)
      .post(`/api/proposals/${sent.body.proposalId}/accept`)
      .set('Authorization', creator.auth)
      .send({});

    const deal = await Deal.create({
      proposalId: sent.body.proposalId,
      amount: 500_000,
      escrowUsed: true,
      status,
    });
    dealId = deal.id;
    return dealId;
  };

  it('lets either party raise a dispute', async () => {
    await setUpReleasedDeal();

    const res = await request(app)
      .post(`/api/deals/${dealId}/dispute`)
      .set('Authorization', creator.auth)
      .send({ reason: 'The brand has not confirmed delivery after two weeks.' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('disputed');
  });

  it('refuses a stranger raising a dispute on someone else’s deal', async () => {
    await setUpReleasedDeal();
    const stranger = await makeBrand(`stranger-${Date.now()}@test.dev`);

    const res = await request(app)
      .post(`/api/deals/${dealId}/dispute`)
      .set('Authorization', stranger.auth)
      .send({ reason: 'I would simply like to interfere here please.' });

    expect(res.status).toBe(403);
  });

  it('surfaces in the admin workspace and resolves with a logged reason', async () => {
    await setUpReleasedDeal();
    await request(app)
      .post(`/api/deals/${dealId}/dispute`)
      .set('Authorization', brand.auth)
      .send({ reason: 'Deliverables were not what we agreed in chat.' });

    const list = await request(app).get('/api/admin/disputes').set('Authorization', admin.auth);
    expect(list.body.total).toBe(1);

    const resolved = await request(app)
      .post(`/api/admin/disputes/${dealId}/resolve`)
      .set('Authorization', admin.auth)
      .send({ outcome: 'release', note: 'Chat transcript shows the work was delivered.' });

    expect(resolved.status).toBe(200);
    expect(resolved.body.status).toBe('released');

    const log = await AuditLog.findOne({ action: 'dispute.release' });
    expect(log!.metadata).toMatchObject({ note: 'Chat transcript shows the work was delivered.' });
  });

  it('demands a reason before resolving', async () => {
    await setUpReleasedDeal();
    await request(app)
      .post(`/api/deals/${dealId}/dispute`)
      .set('Authorization', brand.auth)
      .send({ reason: 'Deliverables were not what we agreed in chat.' });

    const res = await request(app)
      .post(`/api/admin/disputes/${dealId}/resolve`)
      .set('Authorization', admin.auth)
      .send({ outcome: 'release' });

    expect(res.status).toBe(400);
  });

  it('refuses to resolve a deal that is not disputed', async () => {
    await setUpReleasedDeal();

    const res = await request(app)
      .post(`/api/admin/disputes/${dealId}/resolve`)
      .set('Authorization', admin.auth)
      .send({ outcome: 'release', note: 'Nothing to resolve here.' });

    expect(res.status).toBe(409);
  });
});

/* --------------------------------------------------------------- reviews ---- */

describe('post-deal reviews', () => {
  const releasedDeal = async () => {
    const { CreditWallet } = await import('../src/models/CreditWallet');
    const { Deal } = await import('../src/models/Deal');
    await CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: 5 } });

    const sent = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({
        creatorId: creator.profileId,
        briefText: 'A brief that is comfortably longer than twenty characters.',
      });
    await request(app)
      .post(`/api/proposals/${sent.body.proposalId}/accept`)
      .set('Authorization', creator.auth)
      .send({});

    return (
      await Deal.create({
        proposalId: sent.body.proposalId,
        amount: 500_000,
        escrowUsed: true,
        status: 'released',
      })
    ).id as string;
  };

  it('accepts one review per party', async () => {
    const dealId = await releasedDeal();

    const brandReview = await request(app)
      .post(`/api/deals/${dealId}/review`)
      .set('Authorization', brand.auth)
      .send({ rating: 5, text: 'Delivered early and the reels performed.' });
    expect(brandReview.status).toBe(201);

    const creatorReview = await request(app)
      .post(`/api/deals/${dealId}/review`)
      .set('Authorization', creator.auth)
      .send({ rating: 4, text: 'Clear brief, prompt payment.' });
    expect(creatorReview.status).toBe(201);
  });

  it('refuses a second review from the same party', async () => {
    const dealId = await releasedDeal();
    await request(app)
      .post(`/api/deals/${dealId}/review`)
      .set('Authorization', brand.auth)
      .send({ rating: 5, text: 'Great' });

    const again = await request(app)
      .post(`/api/deals/${dealId}/review`)
      .set('Authorization', brand.auth)
      .send({ rating: 1, text: 'Changed my mind' });

    expect(again.status).toBe(409);
  });

  it('rejects a rating outside 1–5', async () => {
    const dealId = await releasedDeal();
    const res = await request(app)
      .post(`/api/deals/${dealId}/review`)
      .set('Authorization', brand.auth)
      .send({ rating: 9, text: 'Off the scale' });

    expect(res.status).toBe(400);
  });
});

/* ------------------------------------------------------------- audit log ---- */

describe('audit log — Section 5', () => {
  it('records every admin mutation with the acting admin', async () => {
    const applied = await request(app)
      .post('/api/verification')
      .set('Authorization', creator.auth)
      .send({ kycDocs: [await uploadDoc()] });

    await request(app)
      .post(`/api/admin/verification/${applied.body.id}/approve`)
      .set('Authorization', admin.auth)
      .send({});

    await request(app)
      .patch('/api/admin/boost-config')
      .set('Authorization', admin.auth)
      .send({ engagementWeight: 0.6 });

    const log = await request(app).get('/api/admin/audit-log').set('Authorization', admin.auth);

    expect(log.body.total).toBe(2);
    const actions = log.body.entries.map((e: { action: string }) => e.action).sort();
    expect(actions).toEqual(['boost-config.update', 'verification.approve']);
    for (const entry of log.body.entries) expect(entry.adminId).toBe(admin.userId);
  });

  it('is admin-only', async () => {
    expect(
      (await request(app).get('/api/admin/audit-log').set('Authorization', brand.auth)).status,
    ).toBe(403);
  });
});
