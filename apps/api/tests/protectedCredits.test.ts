import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv, serveLocal } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Protected credits — ADR-0002, master plan Section 2.3/2.4.
 * Acceptance IDs: T13 (reserve/consume/release), T14 (races), T15 (idempotency
 * + reconciliation), T20 (counteroffer, expiry), plus the D07/D14 flags.
 */

let app: Server;
let brand: TestActor;
let creator: TestActor;
let admin: TestActor;

let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let CreditReservation: typeof import('../src/models/CreditReservation').CreditReservation;
let Proposal: typeof import('../src/models/Proposal').Proposal;
let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let lifecycle: typeof import('../src/services/proposalLifecycle');
let recon: typeof import('../src/services/creditReconciliation');

const BRIEF = 'Launch reel for our new Kolkata outlet, two posts and three stories.';

beforeAll(async () => {
  stubEnv();
  process.env.FEATURE_PROTECTED_CREDITS = 'true';
  process.env.FEATURE_AUTO_SHARE = 'false';
  process.env.FEATURE_ESCROW = 'false';
  process.env.FEATURE_CREATOR_OUTREACH = 'false';
  process.env.PROPOSAL_RESPONSE_WINDOW_HOURS = '72';
  await startTestDb();
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ CreditReservation } = await import('../src/models/CreditReservation'));
  ({ Proposal } = await import('../src/models/Proposal'));
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
  lifecycle = await import('../src/services/proposalLifecycle');
  recon = await import('../src/services/creditReconciliation');
  const { createApp } = await import('../src/app');
  app = await serveLocal(createApp());
});

afterAll(async () => {
  for (const k of [
    'FEATURE_PROTECTED_CREDITS',
    'FEATURE_AUTO_SHARE',
    'FEATURE_ESCROW',
    'FEATURE_CREATOR_OUTREACH',
    'PROPOSAL_RESPONSE_WINDOW_HOURS',
  ]) {
    delete process.env[k];
  }
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  creator = await makeCreator();
  admin = await makeAdmin();
});

/** Funds through a ledger movement so reconciliation stays exact. */
const fund = (credits: number, who: TestActor = brand) =>
  CreditWallet.updateOne(
    { brandId: who.profileId },
    {
      $set: { balance: credits, reserved: 0 },
      $push: { transactions: { type: 'grant', amount: credits, createdAt: new Date() } },
    },
  );

let keySeq = 0;
const newKey = () => `test-key-${Date.now()}-${++keySeq}`;

const send = (opts: { to?: TestActor; key?: string | null; brief?: string; by?: TestActor } = {}) => {
  const r = request(app)
    .post('/api/proposals')
    .set('Authorization', (opts.by ?? brand).auth);
  if (opts.key !== null) r.set('Idempotency-Key', opts.key ?? newKey());
  return r.send({ creatorId: (opts.to ?? creator).profileId, briefText: opts.brief ?? BRIEF });
};

const wallet = async (who: TestActor = brand) => {
  const w = await CreditWallet.findOne({ brandId: who.profileId });
  return { balance: w!.balance, reserved: w!.reserved };
};

const creatorPost = (path: string, body: object = {}, who: TestActor = creator) =>
  request(app).post(path).set('Authorization', who.auth).send(body);

const expectReconciled = async () => {
  const report = await recon.reconcileCredits();
  expect(report.mismatches).toEqual([]);
  expect(report.ok).toBe(true);
};

const validCounter = {
  compensationType: 'hybrid',
  cashPaise: 1_500_000,
  barterDescription: 'Dinner for two plus a ₹2,000 voucher',
  deliverables: 'One reel (45s) and three stories over a weekend',
  deliveryDays: 10,
  validDays: 7,
  message: 'Happy to do this if we can move the shoot to Saturday — $500 upfront works too.',
};

describe('T13 reserve → consume / release', () => {
  it('send reserves exactly one credit and records the movement', async () => {
    await fund(3);
    const res = await send();
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      status: 'sent',
      chargePath: 'reserve',
      creditsRemaining: 2,
      creditsReserved: 1,
    });
    expect(new Date(res.body.expiresAt).getTime()).toBeGreaterThan(Date.now() + 71 * 3600_000);

    expect(await wallet()).toEqual({ balance: 2, reserved: 1 });
    const reservation = await CreditReservation.findOne({ proposalId: res.body.proposalId });
    expect(reservation?.status).toBe('reserved');
    const p = await Proposal.findById(res.body.proposalId);
    expect(p?.creditSpent).toBe(0);
    await expectReconciled();
  });

  it('accept consumes the reservation once and unlocks chat', async () => {
    await fund(2);
    const { body } = await send();
    const acc = await creatorPost(`/api/proposals/${body.proposalId}/accept`);
    expect(acc.status).toBe(200);
    expect(acc.body).toMatchObject({ status: 'accepted', creditConsumed: true, autoShared: false });

    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    expect((await Proposal.findById(body.proposalId))?.creditSpent).toBe(1);
    expect((await CreditReservation.findOne({ proposalId: body.proposalId }))?.status).toBe(
      'consumed',
    );

    const msg = await creatorPost(`/api/chat/proposal/${body.proposalId}/messages`, {
      text: 'Hi! Thanks for reaching out.',
    });
    expect(msg.status).toBe(201);

    // Second accept is a conflict and moves nothing.
    const again = await creatorPost(`/api/proposals/${body.proposalId}/accept`);
    expect(again.status).toBe(409);
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    await expectReconciled();
  });

  it('decline releases the credit back to available', async () => {
    await fund(1);
    const { body } = await send();
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
    const dec = await creatorPost(`/api/proposals/${body.proposalId}/decline`);
    expect(dec.status).toBe(200);
    expect(dec.body).toEqual({ status: 'declined', creditReleased: true });
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    await expectReconciled();
  });

  it('brand withdraw releases; a second withdraw is 409; another brand gets 404', async () => {
    await fund(1);
    const { body } = await send();
    const other = await makeBrand(`other-${Date.now()}@test.dev`);
    const foreign = await request(app)
      .post(`/api/proposals/${body.proposalId}/withdraw`)
      .set('Authorization', other.auth);
    expect(foreign.status).toBe(404);

    const w = await request(app)
      .post(`/api/proposals/${body.proposalId}/withdraw`)
      .set('Authorization', brand.auth);
    expect(w.status).toBe(200);
    expect(w.body).toEqual({ status: 'withdrawn', creditReleased: true });
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });

    const again = await request(app)
      .post(`/api/proposals/${body.proposalId}/withdraw`)
      .set('Authorization', brand.auth);
    expect(again.status).toBe(409);
    await expectReconciled();
  });

  it('a creator cannot withdraw (RBAC)', async () => {
    await fund(1);
    const { body } = await send();
    const res = await creatorPost(`/api/proposals/${body.proposalId}/withdraw`);
    expect(res.status).toBe(403);
  });

  it('insufficient balance → 402, no proposal, no reservation', async () => {
    await fund(0);
    const res = await send();
    expect(res.status).toBe(402);
    expect(res.body.error.code).toBe('INSUFFICIENT_CREDITS');
    expect(await Proposal.countDocuments()).toBe(0);
    expect(await CreditReservation.countDocuments()).toBe(0);
  });

  it('repeat request to a connected creator is free; duplicate pending is rejected', async () => {
    await fund(2);
    const first = await send();
    await creatorPost(`/api/proposals/${first.body.proposalId}/accept`);
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });

    const repeat = await send({ brief: 'Second campaign: Durga Puja special menu reel.' });
    expect(repeat.status).toBe(201);
    expect(repeat.body.chargePath).toBe('free');
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });

    const dup = await send({ brief: 'Third ask while the second is still pending.' });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_PENDING');
    await expectReconciled();
  });
});

describe('T20 expiry and counteroffers', () => {
  const backdate = (id: string) =>
    Proposal.updateOne({ _id: id }, { $set: { expiresAt: new Date(Date.now() - 60_000) } });

  it('accept after the deadline fails even before the worker runs', async () => {
    await fund(1);
    const { body } = await send();
    await backdate(body.proposalId);
    const acc = await creatorPost(`/api/proposals/${body.proposalId}/accept`);
    expect(acc.status).toBe(409);
    expect(acc.body.error.code).toBe('REQUEST_EXPIRED');
    const counter = await creatorPost(
      `/api/proposals/${body.proposalId}/counteroffer`,
      validCounter,
    );
    expect(counter.status).toBe(409);
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
  });

  it('the expiry sweep releases once and is idempotent', async () => {
    await fund(1);
    const { body } = await send();
    await backdate(body.proposalId);
    expect(await lifecycle.expireDueProposals()).toMatchObject({ expired: 1, failed: 0 });
    expect(await lifecycle.expireDueProposals()).toMatchObject({ expired: 0, scanned: 0 });
    expect((await Proposal.findById(body.proposalId))?.status).toBe('expired');
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    await expectReconciled();
  });

  it('a counteroffer keeps the credit locked and chat closed (ADR-0006)', async () => {
    await fund(1);
    const { body } = await send();
    const res = await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'countered', chatUnlocked: false, creditConsumed: false });
    expect(res.body.counteroffer.message).toBe(validCounter.message);
    expect(res.body.counteroffer.cashPaise).toBe(1_500_000);
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
    expect((await CreditReservation.findOne({ proposalId: body.proposalId }))?.status).toBe('reserved');

    // Deadline moved to the counter's validUntil.
    const p = await Proposal.findById(body.proposalId);
    expect(p?.expiresAt?.toISOString()).toBe(p?.counteroffer?.validUntil.toISOString());

    // Chat stays locked for both parties until the brand accepts.
    const chat = await creatorPost(`/api/chat/proposal/${body.proposalId}/messages`, { text: 'Hello there' });
    expect(chat.status).toBe(403);
    const brandChat = await request(app)
      .post(`/api/chat/proposal/${body.proposalId}/messages`)
      .set('Authorization', brand.auth)
      .send({ text: 'Hello there' });
    expect(brandChat.status).toBe(403);

    const list = await request(app).get('/api/proposals').set('Authorization', brand.auth);
    expect(list.body.proposals[0].status).toBe('countered');
    expect(list.body.proposals[0].counteroffer.deliverables).toBe(validCounter.deliverables);
    // Countering is not consent to reveal contact.
    expect(list.body.proposals[0].contact).toBeNull();

    // The creator cannot then accept or decline their own counter.
    expect((await creatorPost(`/api/proposals/${body.proposalId}/accept`)).status).toBe(409);
    expect((await creatorPost(`/api/proposals/${body.proposalId}/decline`)).status).toBe(409);
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
    await expectReconciled();
  });

  it('brand accepts the counter: credit consumed once, chat unlocks, no contact', async () => {
    await fund(1);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    const acc = await request(app)
      .post(`/api/proposals/${body.proposalId}/counter/accept`)
      .set('Authorization', brand.auth);
    expect(acc.status).toBe(200);
    expect(acc.body).toMatchObject({ status: 'accepted', chatUnlocked: true, creditConsumed: true });
    expect(acc.body.counteroffer.decision).toBe('accepted');
    expect(await wallet()).toEqual({ balance: 0, reserved: 0 });
    expect((await Proposal.findById(body.proposalId))?.creditSpent).toBe(1);
    expect((await CreditReservation.findOne({ proposalId: body.proposalId }))?.settleReason).toBe(
      'counter-accepted',
    );

    const msg = await creatorPost(`/api/chat/proposal/${body.proposalId}/messages`, { text: 'Great, see you Saturday' });
    expect(msg.status).toBe(201);

    const again = await request(app)
      .post(`/api/proposals/${body.proposalId}/counter/accept`)
      .set('Authorization', brand.auth);
    expect(again.status).toBe(409);
    const list = await request(app).get('/api/proposals').set('Authorization', brand.auth);
    expect(list.body.proposals[0].contact).toBeNull();
    await expectReconciled();
  });

  it('brand declines the counter: credit released, request closed', async () => {
    await fund(1);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    const dec = await request(app)
      .post(`/api/proposals/${body.proposalId}/counter/decline`)
      .set('Authorization', brand.auth);
    expect(dec.status).toBe(200);
    expect(dec.body).toMatchObject({ status: 'declined', creditReleased: true });
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    expect((await Proposal.findById(body.proposalId))?.counteroffer?.decision).toBe('declined');
    // Accepting afterwards moves nothing.
    const late = await request(app)
      .post(`/api/proposals/${body.proposalId}/counter/accept`)
      .set('Authorization', brand.auth);
    expect(late.status).toBe(409);
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    await expectReconciled();
  });

  it('a lapsed counter cannot be accepted and the sweep returns the credit', async () => {
    await fund(1);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    await backdate(body.proposalId);
    const acc = await request(app)
      .post(`/api/proposals/${body.proposalId}/counter/accept`)
      .set('Authorization', brand.auth);
    expect(acc.status).toBe(409);
    expect(acc.body.error.code).toBe('REQUEST_EXPIRED');
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
    expect(await lifecycle.expireDueProposals()).toMatchObject({ expired: 1, failed: 0 });
    expect((await Proposal.findById(body.proposalId))?.status).toBe('expired');
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    await expectReconciled();
  });

  it('an open counter blocks a repeat request; withdraw releases it', async () => {
    await fund(2);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    const dup = await send();
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_PENDING');
    expect(await wallet()).toEqual({ balance: 1, reserved: 1 });

    const wd = await request(app)
      .post(`/api/proposals/${body.proposalId}/withdraw`)
      .set('Authorization', brand.auth);
    expect(wd.status).toBe(200);
    expect(wd.body).toMatchObject({ status: 'withdrawn', creditReleased: true });
    expect(await wallet()).toEqual({ balance: 2, reserved: 0 });
    await expectReconciled();
  });

  it('racing accept and decline of one counter: exactly one wins', async () => {
    await fund(1);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    const [a, d] = await Promise.all([
      request(app).post(`/api/proposals/${body.proposalId}/counter/accept`).set('Authorization', brand.auth),
      request(app).post(`/api/proposals/${body.proposalId}/counter/decline`).set('Authorization', brand.auth),
    ]);
    expect([a.status, d.status].sort()).toEqual([200, 409]);
    const w = await wallet();
    expect(w.reserved).toBe(0);
    expect(w.balance).toBe(a.status === 200 ? 0 : 1);
    await expectReconciled();
  });

  it('another brand cannot answer this counter (404, no existence leak)', async () => {
    await fund(1);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    const other = await makeBrand();
    for (const path of ['accept', 'decline']) {
      const r = await request(app)
        .post(`/api/proposals/${body.proposalId}/counter/${path}`)
        .set('Authorization', other.auth);
      expect(r.status).toBe(404);
    }
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
  });

  it('placeholder counteroffers are rejected without moving credit', async () => {
    await fund(1);
    const { body } = await send();
    const bad = await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, {
      compensationType: 'cash',
      deliverables: 'stuff',
      deliveryDays: 5,
      validDays: 7,
      message: 'ok',
    });
    expect(bad.status).toBe(400);
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
  });

  it('another creator cannot counter or accept this proposal (404, no existence leak)', async () => {
    await fund(1);
    const { body } = await send();
    const stranger = await makeCreator();
    const c = await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter, stranger);
    expect(c.status).toBe(404);
    const a = await creatorPost(`/api/proposals/${body.proposalId}/accept`, {}, stranger);
    expect(a.status).toBe(404);
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
  });
});

describe('T14 races', () => {
  it('parallel sends to two creators against one credit: exactly one succeeds', async () => {
    await fund(1);
    const second = await makeCreator();
    const results = await Promise.all([send(), send({ to: second })]);
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 402]);
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
    expect(await Proposal.countDocuments()).toBe(1);
    await expectReconciled();
  });

  it('accept vs withdraw: one terminal winner, credit settled once', async () => {
    for (let i = 0; i < 5; i += 1) {
      await clearDb();
      brand = await makeBrand(`race-${i}-${Date.now()}@test.dev`);
      creator = await makeCreator();
      await fund(1);
      const { body } = await send();
      const [acc, wd] = await Promise.all([
        creatorPost(`/api/proposals/${body.proposalId}/accept`),
        request(app)
          .post(`/api/proposals/${body.proposalId}/withdraw`)
          .set('Authorization', brand.auth),
      ]);
      const winners = [acc.status, wd.status].filter((s) => s === 200);
      expect(winners).toHaveLength(1);
      const w = await wallet();
      expect(w.reserved).toBe(0);
      expect(w.balance).toBe(acc.status === 200 ? 0 : 1);
      await expectReconciled();
    }
  });

  it('accept vs expiry sweep: one terminal winner', async () => {
    await fund(1);
    const { body } = await send();
    // Deadline 300 ms out: whichever transition commits first wins.
    await Proposal.updateOne(
      { _id: body.proposalId },
      { $set: { expiresAt: new Date(Date.now() + 300) } },
    );
    await new Promise((r) => setTimeout(r, 320));
    const [acc, sweep] = await Promise.all([
      creatorPost(`/api/proposals/${body.proposalId}/accept`),
      lifecycle.expireDueProposals(),
    ]);
    const p = await Proposal.findById(body.proposalId);
    expect(['accepted', 'expired']).toContain(p?.status);
    if (p?.status === 'expired') {
      expect(acc.status).toBe(409);
      expect(sweep.expired).toBe(1);
    }
    expect((await wallet()).reserved).toBe(0);
    await expectReconciled();
  });
});

describe('T15 idempotency and reconciliation', () => {
  it('same key + same payload replays without moving credit', async () => {
    await fund(3);
    const key = newKey();
    const a = await send({ key });
    const b = await send({ key });
    expect(a.status).toBe(201);
    expect(b.status).toBe(200);
    expect(b.body.replayed).toBe(true);
    expect(b.body.proposalId).toBe(a.body.proposalId);
    expect(await wallet()).toEqual({ balance: 2, reserved: 1 });
    expect(await Proposal.countDocuments()).toBe(1);
  });

  it('concurrent identical requests with one key reserve once', async () => {
    await fund(3);
    const key = newKey();
    const results = await Promise.all([send({ key }), send({ key }), send({ key })]);
    const ids = new Set(results.map((r) => r.body.proposalId));
    expect(ids.size).toBe(1);
    expect(results.every((r) => r.status === 200 || r.status === 201)).toBe(true);
    expect(await wallet()).toEqual({ balance: 2, reserved: 1 });
    await expectReconciled();
  });

  it('same key + different payload → 409 IDEMPOTENCY_CONFLICT', async () => {
    await fund(3);
    const key = newKey();
    await send({ key });
    const res = await send({ key, brief: 'A different brief that is long enough to pass.' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('IDEMPOTENCY_CONFLICT');
  });

  it('missing or malformed Idempotency-Key → 400 and no wallet change', async () => {
    await fund(1);
    expect((await send({ key: null })).status).toBe(400);
    expect((await send({ key: 'bad key!' })).status).toBe(400);
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
  });

  it('reconciliation flags a wallet edited outside the ledger', async () => {
    await fund(2);
    await CreditWallet.updateOne({ brandId: brand.profileId }, { $inc: { balance: 5 } });
    const report = await recon.reconcileCredits();
    expect(report.ok).toBe(false);
    expect(report.mismatches[0]).toMatchObject({ balance: 7, expectedBalance: 2 });
  });

  it('admin reconciliation endpoint is admin-only', async () => {
    await fund(1);
    const ok = await request(app)
      .get('/api/admin/credit-reconciliation')
      .set('Authorization', admin.auth);
    expect(ok.status).toBe(200);
    expect(ok.body.ok).toBe(true);
    const denied = await request(app)
      .get('/api/admin/credit-reconciliation')
      .set('Authorization', brand.auth);
    expect(denied.status).toBe(403);
  });
});

describe('V2 flags: auto-share (D07), escrow (D14), creator outreach (D03)', () => {
  it('auto-share is off: accept never reveals contact and the toggle is refused', async () => {
    await CreatorProfile.updateOne({ _id: creator.profileId }, { $set: { autoShareContact: true } });
    await fund(1);
    const { body } = await send();
    const acc = await creatorPost(`/api/proposals/${body.proposalId}/accept`);
    expect(acc.body.autoShared).toBe(false);

    const list = await request(app).get('/api/proposals').set('Authorization', brand.auth);
    expect(list.body.proposals[0].contact).toBeNull();

    const toggle = await request(app)
      .patch('/api/profile')
      .set('Authorization', creator.auth)
      .send({ autoShareContact: true });
    expect(toggle.status).toBe(403);

    const prof = await request(app).get('/api/profile').set('Authorization', creator.auth);
    expect(prof.body.profile.autoShareAllowed).toBe(false);
  });

  it('escrow creation is disabled', async () => {
    const res = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId: '64b000000000000000000001', amountPaise: 500_000 });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FEATURE_DISABLED');
  });

  it('creator outreach is disabled', async () => {
    const res = await creatorPost('/api/contact-requests', {
      brandId: brand.profileId,
      messageText: 'Hello, I would love to work with you on a reel.',
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FEATURE_DISABLED');
  });

  it('GET /api/features exposes the switches', async () => {
    const res = await request(app).get('/api/features');
    expect(res.body).toEqual({
      protectedCredits: true,
      autoShare: false,
      escrow: false,
      creatorOutreach: false,
      responseWindowHours: 72,
    });
  });

  it('balance endpoint reports reserved credits', async () => {
    await fund(2);
    await send();
    const res = await request(app).get('/api/credits/balance').set('Authorization', brand.auth);
    expect(res.body.balance).toBe(1);
    expect(res.body.reserved).toBe(1);
    expect(res.body.transactions.map((t: { type: string }) => t.type)).toContain('reserve');
  });
});

describe('security review regressions (2026-12-10)', () => {
  it('re-sharing a subset after revoke does not resurrect revoked fields', async () => {
    await fund(1);
    const { body } = await send();
    await creatorPost(`/api/proposals/${body.proposalId}/accept`);

    const share = await creatorPost(`/api/proposals/${body.proposalId}/share-contact`, {
      sharedFields: ['phone', 'email'],
    });
    expect(share.status).toBe(201);
    const reveals = await request(app).get('/api/reveals').set('Authorization', creator.auth);
    const revealId = reveals.body.reveals?.[0]?.id ?? reveals.body[0]?.id;
    expect(revealId).toBeTruthy();
    expect((await creatorPost(`/api/reveals/${revealId}/revoke`)).status).toBe(200);

    const reshare = await creatorPost(`/api/proposals/${body.proposalId}/share-contact`, {
      sharedFields: ['phone'],
    });
    expect([200, 201]).toContain(reshare.status);

    const list = await request(app).get('/api/proposals').set('Authorization', brand.auth);
    const contact = list.body.proposals[0].contact;
    expect(contact.phone).toBeTruthy();
    expect(contact.email).toBeUndefined();
  });

  it('counteroffer response and brand list carry no contact fields', async () => {
    await fund(1);
    const { body } = await send();
    const res = await creatorPost(`/api/proposals/${body.proposalId}/counteroffer`, validCounter);
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('private@creator.test');
    expect(text).not.toContain('98301');
    expect(text).not.toContain('@secret.handle');
    const list = await request(app).get('/api/proposals').set('Authorization', brand.auth);
    expect(list.body.proposals[0].contact).toBeNull();
  });

  it('RBAC matrix for the new routes', async () => {
    await fund(1);
    const { body } = await send();
    const id = body.proposalId;
    const as = (who: TestActor, method: 'get' | 'post', path: string, payload: object = {}) =>
      request(app)[method](path).set('Authorization', who.auth).send(payload);

    // withdraw: brand only
    expect((await as(creator, 'post', `/api/proposals/${id}/withdraw`)).status).toBe(403);
    expect((await as(admin, 'post', `/api/proposals/${id}/withdraw`)).status).toBe(403);
    expect((await request(app).post(`/api/proposals/${id}/withdraw`)).status).toBe(401);
    // counteroffer: creator only
    expect((await as(brand, 'post', `/api/proposals/${id}/counteroffer`, validCounter)).status).toBe(403);
    expect((await as(admin, 'post', `/api/proposals/${id}/counteroffer`, validCounter)).status).toBe(403);
    expect((await request(app).post(`/api/proposals/${id}/counteroffer`).send(validCounter)).status).toBe(401);
    // counter accept/decline: brand only
    for (const path of ['accept', 'decline']) {
      expect((await as(creator, 'post', `/api/proposals/${id}/counter/${path}`)).status).toBe(403);
      expect((await as(admin, 'post', `/api/proposals/${id}/counter/${path}`)).status).toBe(403);
      expect((await request(app).post(`/api/proposals/${id}/counter/${path}`)).status).toBe(401);
    }
    // reconciliation: admin only
    expect((await as(brand, 'get', '/api/admin/credit-reconciliation')).status).toBe(403);
    expect((await as(creator, 'get', '/api/admin/credit-reconciliation')).status).toBe(403);
    expect((await request(app).get('/api/admin/credit-reconciliation')).status).toBe(401);
    // nothing moved
    expect(await wallet()).toEqual({ balance: 0, reserved: 1 });
  });
});

describe('finance review regressions (2026-12-10)', () => {
  const backdate = (id: string) =>
    Proposal.updateOne({ _id: id }, { $set: { expiresAt: new Date(Date.now() - 60_000) } });

  it('a poisoned row does not stall the sweep for others', async () => {
    await fund(2);
    const second = await makeCreator();
    const a = await send();
    const b = await send({ to: second });
    await backdate(a.body.proposalId);
    await backdate(b.body.proposalId);
    // Break the invariant for one brand row only: drop wallet.reserved to 0.
    // Then the first settlement aborts; the second must still go through.
    await CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { reserved: 1 } });
    const result = await lifecycle.expireDueProposals();
    expect(result.expired).toBe(1);
    expect(result.failed).toBe(1);
  });

  it('a lapsed-but-unswept request does not block a new one to the same creator', async () => {
    await fund(2);
    const first = await send();
    await backdate(first.body.proposalId);
    const again = await send({ brief: 'Trying again with a new brief for the weekend.' });
    expect(again.status).toBe(201);
    expect((await Proposal.findById(first.body.proposalId))?.status).toBe('expired');
    // first released, second reserved
    expect(await wallet()).toEqual({ balance: 1, reserved: 1 });
    await expectReconciled();
  });

  it('a replayed key reports the current status, not "sent"', async () => {
    await fund(1);
    const key = newKey();
    const first = await send({ key });
    await creatorPost(`/api/proposals/${first.body.proposalId}/decline`);
    const replay = await send({ key });
    expect(replay.status).toBe(200);
    expect(replay.body.status).toBe('declined');
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
  });

  it('V1 charge-on-send proposals cannot be withdrawn (409), and nothing moves', async () => {
    await fund(1);
    const v1 = await Proposal.create({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: BRIEF,
      status: 'sent',
      creditSpent: 1,
      chargePath: 'spend',
    });
    const res = await request(app)
      .post(`/api/proposals/${v1.id}/withdraw`)
      .set('Authorization', brand.auth);
    expect(res.status).toBe(409);
    expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
  });

  it('withdraw still works for a reserved request after the flag is switched off (rollback)', async () => {
    await fund(1);
    const { body } = await send();
    process.env.FEATURE_PROTECTED_CREDITS = 'false';
    try {
      const res = await request(app)
        .post(`/api/proposals/${body.proposalId}/withdraw`)
        .set('Authorization', brand.auth);
      expect(res.status).toBe(200);
      expect(res.body.creditReleased).toBe(true);
      expect(await wallet()).toEqual({ balance: 1, reserved: 0 });
    } finally {
      process.env.FEATURE_PROTECTED_CREDITS = 'true';
    }
  });
});
