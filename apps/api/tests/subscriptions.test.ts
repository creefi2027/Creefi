import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, serveLocal, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeBrand, makeCreator, type TestActor } from './helpers';

/** Prepaid monthly plans: status read, lapse at renewsAt, renewal allowed once lapsed. */

let app: Server;
let brand: TestActor;
let otherBrand: TestActor;
let creator: TestActor;

let Subscription: typeof import('../src/models/Subscription').Subscription;
let lapseDueSubscriptions: typeof import('../src/services/subscriptions').lapseDueSubscriptions;

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ Subscription } = await import('../src/models/Subscription'));
  ({ lapseDueSubscriptions } = await import('../src/services/subscriptions'));
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  otherBrand = await makeBrand(`other-${Date.now()}@test.dev`);
  creator = await makeCreator();
});

const current = (who: TestActor) =>
  request(app).get('/api/subscriptions/current').set('Authorization', who.auth);

const plant = (who: TestActor, renewsAt: Date, status: 'active' | 'past_due' = 'active') =>
  Subscription.create({ brandId: who.profileId, plan: 'growth', monthlyCredits: 50, renewsAt, status });

describe('GET /api/subscriptions/current', () => {
  it('returns null without a plan', async () => {
    const res = await current(brand);
    expect(res.status).toBe(200);
    expect(res.body.subscription).toBeNull();
  });

  it('returns only the caller brand’s own plan', async () => {
    const renewsAt = new Date(Date.now() + 10 * 86_400_000);
    await plant(otherBrand, renewsAt);
    expect((await current(brand)).body.subscription).toBeNull();
    expect((await current(otherBrand)).body.subscription).toMatchObject({ plan: 'growth', status: 'active' });
  });

  it('reports a run-out plan as past_due even before the sweep', async () => {
    await plant(brand, new Date(Date.now() - 1000));
    expect((await current(brand)).body.subscription.status).toBe('past_due');
  });

  it('is brand-only', async () => {
    expect((await current(creator)).status).toBe(403);
    expect((await request(app).get('/api/subscriptions/current')).status).toBe(401);
  });
});

describe('lapse sweep', () => {
  it('lapses only plans whose renewsAt has passed', async () => {
    await plant(brand, new Date(Date.now() - 1000));
    await plant(otherBrand, new Date(Date.now() + 86_400_000));

    expect(await lapseDueSubscriptions()).toBe(1);
    expect((await Subscription.findOne({ brandId: brand.profileId }))!.status).toBe('past_due');
    expect((await Subscription.findOne({ brandId: otherBrand.profileId }))!.status).toBe('active');
  });

  it('a lapsed plan can be renewed at checkout; a live one cannot be bought twice', async () => {
    await plant(otherBrand, new Date(Date.now() + 86_400_000));
    const dup = await request(app)
      .post('/api/subscriptions/checkout')
      .set('Authorization', otherBrand.auth)
      .send({ plan: 'growth' });
    expect(dup.status).toBe(409);

    await plant(brand, new Date(Date.now() - 1000));
    const renew = await request(app)
      .post('/api/subscriptions/checkout')
      .set('Authorization', brand.auth)
      .send({ plan: 'growth' });
    expect(renew.status).not.toBe(409);
  });
});
