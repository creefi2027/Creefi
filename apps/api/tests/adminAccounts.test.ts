import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, serveLocal, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Admin account tools: lookup, single-use reset link, suspension. Every
 * mutation audited; admins cannot act on admins; gated fields never appear.
 */

let app: Server;
let brand: TestActor;
let creator: TestActor;
let admin: TestActor;
let otherAdmin: TestActor;

let AuditLog: typeof import('../src/models/AuditLog').AuditLog;
let PasswordResetToken: typeof import('../src/models/PasswordResetToken').PasswordResetToken;
let User: typeof import('../src/models/User').User;

const NEW_PASSWORD = 'a-brand-new-password-42';

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ AuditLog } = await import('../src/models/AuditLog'));
  ({ PasswordResetToken } = await import('../src/models/PasswordResetToken'));
  ({ User } = await import('../src/models/User'));
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand('shop@brand.test');
  creator = await makeCreator({ email: 'maker@creator.test' });
  admin = await makeAdmin();
  otherAdmin = await makeAdmin();
});

const as = (who: TestActor, method: 'get' | 'post', path: string) =>
  request(app)[method](path).set('Authorization', who.auth);

const issue = (target: TestActor) => as(admin, 'post', `/api/admin/accounts/${target.userId}/reset-link`);
const redeem = (token: string, password = NEW_PASSWORD) =>
  request(app).post('/api/auth/reset-password').send({ token, password });

describe('account lookup', () => {
  it('finds by sign-in email fragment and role, with names and no contact fields', async () => {
    const res = await as(admin, 'get', '/api/admin/accounts?q=maker');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.accounts[0]).toMatchObject({
      id: creator.userId,
      role: 'creator',
      email: 'maker@creator.test',
      name: 'Test Creator',
      status: 'active',
    });
    const body = JSON.stringify(res.body);
    expect(body).not.toContain('private@creator.test');
    expect(body).not.toContain('98301');
    expect(body).not.toContain('@secret.handle');

    const brands = await as(admin, 'get', '/api/admin/accounts?role=brand');
    expect(brands.body.accounts.map((a: { id: string }) => a.id)).toEqual([brand.userId]);
  });

  it('treats the query as text, not a pattern', async () => {
    const res = await as(admin, 'get', '/api/admin/accounts?q=.*');
    expect(res.body.total).toBe(0);
  });

  it('is admin-only', async () => {
    expect((await as(brand, 'get', '/api/admin/accounts')).status).toBe(403);
    expect((await as(creator, 'get', '/api/admin/accounts')).status).toBe(403);
    expect((await as(brand, 'post', `/api/admin/accounts/${creator.userId}/reset-link`)).status).toBe(403);
    expect((await request(app).get('/api/admin/accounts')).status).toBe(401);
  });
});

describe('reset link', () => {
  it('issues a link, stores only its hash, and audits without the token', async () => {
    const res = await issue(brand);

    expect(res.status).toBe(201);
    expect(res.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const stored = await PasswordResetToken.findOne({}).lean();
    expect(stored!.tokenHash).not.toBe(res.body.token);
    const log = await AuditLog.findOne({ action: 'account.reset-link.issue' }).lean();
    expect(log).toBeTruthy();
    expect(JSON.stringify(log)).not.toContain(res.body.token);
  });

  it('redeems once: new password works, old sessions end, the link dies', async () => {
    const { token } = (await issue(brand)).body;

    expect((await redeem(token)).status).toBe(200);
    // The old session token, issued in the same second as the reset, is dead.
    expect((await as(brand, 'get', '/api/auth/me')).status).toBe(401);
    await new Promise((r) => setTimeout(r, 1100));

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'shop@brand.test', password: NEW_PASSWORD });
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);

    expect((await redeem(token, 'yet-another-password-9')).status).toBe(401);
  });

  it('a newer link replaces the older one', async () => {
    const first = (await issue(brand)).body.token;
    const second = (await issue(brand)).body.token;

    expect((await redeem(first)).status).toBe(401);
    expect((await redeem(second)).status).toBe(200);
  });

  it('an expired link does nothing', async () => {
    const { token } = (await issue(brand)).body;
    await PasswordResetToken.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });

    expect((await redeem(token)).status).toBe(401);
  });

  it('rejects a weak password and a malformed token', async () => {
    const { token } = (await issue(brand)).body;
    expect((await redeem(token, 'short')).status).toBe(400);
    expect((await redeem('not-a-token')).status).toBe(400);
  });

  it('refuses admin targets and the caller themselves', async () => {
    expect((await issue(otherAdmin)).status).toBe(403);
    expect((await as(admin, 'post', `/api/admin/accounts/${admin.userId}/reset-link`)).status).toBe(403);
  });
});

describe('suspension', () => {
  const reason = { reason: 'Spam reported by three creators' };

  it('suspends with an audit entry, ends access, and reactivates', async () => {
    const res = await as(admin, 'post', `/api/admin/accounts/${brand.userId}/suspend`).send(reason);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('suspended');
    expect((await as(brand, 'get', '/api/auth/me')).status).toBe(401);
    expect(await AuditLog.countDocuments({ action: 'account.suspend' })).toBe(1);

    // A suspended account cannot be handed a reset link.
    expect((await issue(brand)).status).toBe(403);

    const back = await as(admin, 'post', `/api/admin/accounts/${brand.userId}/reactivate`).send(reason);
    expect(back.body.status).toBe('active');
    expect((await as(brand, 'get', '/api/auth/me')).status).toBe(200);
  });

  it('needs a reason and refuses deleted accounts', async () => {
    expect((await as(admin, 'post', `/api/admin/accounts/${brand.userId}/suspend`).send({})).status).toBe(400);

    await User.updateOne(
      { _id: creator.userId },
      { $set: { isActive: false, email: `deleted+${creator.userId}@deleted.creefi.invalid` } },
    );
    const res = await as(admin, 'post', `/api/admin/accounts/${creator.userId}/reactivate`).send(reason);
    expect(res.status).toBe(403);
  });
});

describe('login limiter', () => {
  it('locks one account after 10 bad passwords without affecting another', async () => {
    const attempt = (email: string) =>
      request(app).post('/api/auth/login').send({ email, password: 'wrong-password-123' });

    for (let i = 0; i < 10; i += 1) {
      expect((await attempt('shop@brand.test')).status).toBe(401);
    }
    expect((await attempt('shop@brand.test')).status).toBe(429);
    // Same IP, different account: still allowed to try.
    expect((await attempt('maker@creator.test')).status).toBe(401);
  });
});
