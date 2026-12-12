import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, serveLocal, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Creator contact details (PATCH /api/profile/contact) and the contact state
 * the chat route returns to each party. CLAUDE.md Section 2: the brand side
 * sees contact only through a granted reveal for its own pair.
 */

let app: Server;
let brand: TestActor;
let otherBrand: TestActor;
let creator: TestActor;
let admin: TestActor;

let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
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
  admin = await makeAdmin();
});

const as = (who: TestActor, method: 'get' | 'post' | 'patch' | 'delete', path: string) =>
  request(app)[method](path).set('Authorization', who.auth);

const reachOut = (to: TestActor = brand) =>
  as(creator, 'post', '/api/contact-requests').send({
    brandId: to.profileId,
    messageText: 'I would love to work with you on this.',
  });

describe('PATCH /api/profile/contact', () => {
  it('saves a phone, normalising a bare Indian mobile to +91', async () => {
    const res = await as(creator, 'patch', '/api/profile/contact').send({
      phone: '98300 12345',
      email: 'Me@Example.COM',
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ phone: '+919830012345', email: 'me@example.com' });
    const stored = await CreatorProfile.findById(creator.profileId).select('+phone +email');
    expect(stored!.phone).toBe('+919830012345');
  });

  it('clears a value with null', async () => {
    const res = await as(creator, 'patch', '/api/profile/contact').send({ phone: null });

    expect(res.status).toBe(200);
    expect(res.body.phone).toBeNull();
    const stored = await CreatorProfile.findById(creator.profileId).select('+phone');
    expect(stored!.phone).toBeUndefined();
  });

  it('rejects a malformed phone, an empty body and unknown keys', async () => {
    expect((await as(creator, 'patch', '/api/profile/contact').send({ phone: '12' })).status).toBe(400);
    expect((await as(creator, 'patch', '/api/profile/contact').send({})).status).toBe(400);
    expect(
      (await as(creator, 'patch', '/api/profile/contact').send({ phone: '9830012345', tier: 'mega' }))
        .status,
    ).toBe(400);
  });

  it('is creator-only', async () => {
    expect((await as(brand, 'patch', '/api/profile/contact').send({ phone: '9830012345' })).status).toBe(403);
    expect((await as(admin, 'patch', '/api/profile/contact').send({ phone: '9830012345' })).status).toBe(403);
    expect((await request(app).patch('/api/profile/contact').send({ phone: '9830012345' })).status).toBe(401);
  });

  it('the general profile PATCH still refuses gated fields', async () => {
    const res = await as(creator, 'patch', '/api/profile').send({ phone: '9830012345' });
    expect(res.status).toBe(400);
  });
});

describe('chat contact state', () => {
  it('brand on an unlocked creator-initiated thread gets contact null before any share', async () => {
    const thread = (await reachOut()).body.contactRequestId as string;

    const res = await as(brand, 'get', `/api/chat/contact-request/${thread}/messages`);

    expect(res.status).toBe(200);
    expect(res.body.contactState).toEqual({ side: 'brand', contact: null });
    expect(JSON.stringify(res.body)).not.toContain('private@creator.test');
    expect(JSON.stringify(res.body)).not.toContain('@secret.handle');
  });

  it('creator sees what is on file and no share yet', async () => {
    const thread = (await reachOut()).body.contactRequestId as string;

    const res = await as(creator, 'get', `/api/chat/contact-request/${thread}/messages`);

    expect(res.body.contactState).toEqual({
      side: 'creator',
      share: null,
      onFile: ['phone', 'email', 'handle'],
    });
    // The creator's own values are not echoed into chat.
    expect(JSON.stringify(res.body)).not.toContain('private@creator.test');
  });

  it('after a share, the brand sees exactly the shared field and the creator sees the grant', async () => {
    const thread = (await reachOut()).body.contactRequestId as string;
    const shared = await as(creator, 'post', `/api/contact-requests/${thread}/share-contact`).send({
      sharedFields: ['email'],
    });
    expect(shared.status).toBe(201);

    const brandView = await as(brand, 'get', `/api/chat/contact-request/${thread}/messages`);
    expect(brandView.body.contactState).toEqual({
      side: 'brand',
      contact: { email: 'private@creator.test' },
    });

    const creatorView = await as(creator, 'get', `/api/chat/contact-request/${thread}/messages`);
    expect(creatorView.body.contactState.share).toEqual({
      revealId: shared.body.revealId,
      sharedFields: ['email'],
    });
  });

  it('a share with one brand never reaches another brand', async () => {
    const thread = (await reachOut()).body.contactRequestId as string;
    await as(creator, 'post', `/api/contact-requests/${thread}/share-contact`).send({
      sharedFields: ['phone', 'email'],
    });
    const otherThread = (await reachOut(otherBrand)).body.contactRequestId as string;

    const res = await as(otherBrand, 'get', `/api/chat/contact-request/${otherThread}/messages`);

    expect(res.body.contactState).toEqual({ side: 'brand', contact: null });
  });

  it('revoking takes contact back out of the brand view', async () => {
    const thread = (await reachOut()).body.contactRequestId as string;
    const shared = await as(creator, 'post', `/api/contact-requests/${thread}/share-contact`).send({
      sharedFields: ['phone'],
    });
    await as(creator, 'post', `/api/reveals/${shared.body.revealId}/revoke`).send({});

    const res = await as(brand, 'get', `/api/chat/contact-request/${thread}/messages`);
    expect(res.body.contactState.contact).toBeNull();
  });

  it('clearing a shared value stops it reaching the brand', async () => {
    const thread = (await reachOut()).body.contactRequestId as string;
    await as(creator, 'post', `/api/contact-requests/${thread}/share-contact`).send({
      sharedFields: ['phone'],
    });
    await as(creator, 'patch', '/api/profile/contact').send({ phone: null });

    const res = await as(brand, 'get', `/api/chat/contact-request/${thread}/messages`);
    expect(res.body.contactState.contact).toBeNull();
  });
});
