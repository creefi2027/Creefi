import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, serveLocal, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Rule 13 / Section 6.6 / Section 10: the proposal limiter reads admin-edited
 * config, and a blocked send loses no credit and creates no Proposal.
 */

let app: Server;
let brand: TestActor;
let otherBrand: TestActor;
let creators: TestActor[];
let admin: TestActor;

let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let Proposal: typeof import('../src/models/Proposal').Proposal;
let AuditLog: typeof import('../src/models/AuditLog').AuditLog;

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ Proposal } = await import('../src/models/Proposal'));
  ({ AuditLog } = await import('../src/models/AuditLog'));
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
  creators = await Promise.all([makeCreator(), makeCreator(), makeCreator(), makeCreator()]);
  admin = await makeAdmin();
  for (const b of [brand, otherBrand]) {
    await CreditWallet.updateOne({ brandId: b.profileId }, { $set: { balance: 10, reserved: 0 } });
  }
});

const as = (who: TestActor, method: 'get' | 'post' | 'patch', path: string) =>
  request(app)[method](path).set('Authorization', who.auth);

let seq = 0;
const send = (by: TestActor, to: TestActor) =>
  as(by, 'post', '/api/proposals')
    .set('Idempotency-Key', `rl-${Date.now()}-${++seq}`)
    .send({ creatorId: to.profileId, briefText: 'A brief comfortably longer than twenty chars.' });

const setLimit = (max: number, minutes = 60) =>
  as(admin, 'patch', '/api/admin/rate-limits').send({
    proposalMaxPerWindow: max,
    proposalWindowMinutes: minutes,
  });

describe('admin rate-limit config', () => {
  it('seeds from env on first read', async () => {
    const res = await as(admin, 'get', '/api/admin/rate-limits');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ proposalWindowMinutes: 60, proposalMaxPerWindow: 30 });
  });

  it('updates and writes an audit entry with before and after', async () => {
    const res = await setLimit(5, 30);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ proposalWindowMinutes: 30, proposalMaxPerWindow: 5 });

    const log = await AuditLog.findOne({ action: 'rate-limits.update' }).lean();
    expect(log).toBeTruthy();
    expect((log as unknown as { metadata: Record<string, unknown> }).metadata).toMatchObject({
      before: { proposalMaxPerWindow: 30 },
      changes: { proposalMaxPerWindow: 5 },
    });
  });

  it('rejects out-of-range, empty and unknown values', async () => {
    expect((await as(admin, 'patch', '/api/admin/rate-limits').send({ proposalMaxPerWindow: 0 })).status).toBe(400);
    expect((await as(admin, 'patch', '/api/admin/rate-limits').send({})).status).toBe(400);
    expect((await as(admin, 'patch', '/api/admin/rate-limits').send({ foo: 1 })).status).toBe(400);
  });

  it('is admin-only', async () => {
    expect((await as(brand, 'get', '/api/admin/rate-limits')).status).toBe(403);
    expect((await as(creators[0]!, 'patch', '/api/admin/rate-limits').send({ proposalMaxPerWindow: 999 })).status).toBe(403);
    expect((await request(app).get('/api/admin/rate-limits')).status).toBe(401);
  });
});

describe('proposal limiter', () => {
  it('a blocked send loses no credit and creates no proposal', async () => {
    await setLimit(2);
    expect((await send(brand, creators[0]!)).status).toBe(201);
    expect((await send(brand, creators[1]!)).status).toBe(201);

    const walletBefore = await CreditWallet.findOne({ brandId: brand.profileId }).lean();
    const countBefore = await Proposal.countDocuments({ brandId: brand.profileId });

    const blocked = await send(brand, creators[2]!);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);

    const walletAfter = await CreditWallet.findOne({ brandId: brand.profileId }).lean();
    expect(walletAfter!.balance).toBe(walletBefore!.balance);
    expect(walletAfter!.reserved ?? 0).toBe(walletBefore!.reserved ?? 0);
    expect(walletAfter!.transactions.length).toBe(walletBefore!.transactions.length);
    expect(await Proposal.countDocuments({ brandId: brand.profileId })).toBe(countBefore);
  });

  it('is per brand: one brand at its limit does not block another', async () => {
    await setLimit(1);
    expect((await send(brand, creators[0]!)).status).toBe(201);
    expect((await send(brand, creators[1]!)).status).toBe(429);
    expect((await send(otherBrand, creators[1]!)).status).toBe(201);
  });

  it('only counts proposals inside the window', async () => {
    await setLimit(1, 10);
    expect((await send(brand, creators[0]!)).status).toBe(201);
    // Age the proposal past the window.
    await Proposal.collection.updateMany(
      { brandId: (await Proposal.findOne({ brandId: brand.profileId }))!.brandId },
      { $set: { createdAt: new Date(Date.now() - 11 * 60_000) } },
    );
    expect((await send(brand, creators[1]!)).status).toBe(201);
  });

  it('raising the limit takes effect on the next send', async () => {
    await setLimit(1);
    await send(brand, creators[0]!);
    expect((await send(brand, creators[1]!)).status).toBe(429);
    await setLimit(3);
    expect((await send(brand, creators[1]!)).status).toBe(201);
  });
});
