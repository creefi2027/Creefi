import type { Server } from 'node:http';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv, useLegacyV1Flags, serveLocal } from './setup';
import { makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Credit deduction — CLAUDE.md Rule 11, Section 6.3, Section 10.
 *
 * Section 10 names the case that matters: "two simultaneous proposal sends
 * against a 1-credit balance must result in exactly one success."
 */

let app: Server;
let brand: TestActor;
let creator: TestActor;

let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let Proposal: typeof import('../src/models/Proposal').Proposal;
let ledger: typeof import('../src/services/creditLedger');

beforeAll(async () => {
  stubEnv();
  useLegacyV1Flags(); // covers the V1 rollback paths; adopted defaults: protectedCredits.test.ts
  await startTestDb();
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ Proposal } = await import('../src/models/Proposal'));
  ledger = await import('../src/services/creditLedger');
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

const fund = (credits: number) =>
  CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: credits } });

const send = (brief = 'A brief that is comfortably longer than twenty characters.') =>
  request(app)
    .post('/api/proposals')
    .set('Authorization', brand.auth)
    .send({ creatorId: creator.profileId, briefText: brief });

describe('spendCreditAndCreateProposal', () => {
  it('deducts exactly one credit and creates one proposal', async () => {
    await fund(3);

    const result = await ledger.spendCreditAndCreateProposal({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: 'A brief that is comfortably longer than twenty characters.',
    });

    expect(result.balanceAfter).toBe(2);
    expect(await Proposal.countDocuments({ brandId: brand.profileId })).toBe(1);
  });

  it('records the spend against the proposal so the ledger is traceable', async () => {
    await fund(1);

    const result = await ledger.spendCreditAndCreateProposal({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: 'A brief that is comfortably longer than twenty characters.',
    });

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    const spend = wallet!.transactions.find((t) => t.type === 'spend');

    expect(spend).toBeDefined();
    expect(spend!.amount).toBe(1);
    expect(spend!.ref?.toString()).toBe(result.proposalId);
  });

  it('refuses on a zero balance and creates nothing', async () => {
    await fund(0);

    await expect(
      ledger.spendCreditAndCreateProposal({
        brandId: brand.profileId,
        creatorId: creator.profileId,
        briefText: 'A brief that is comfortably longer than twenty characters.',
      }),
    ).rejects.toThrow(/Not enough credits/);

    expect(await Proposal.countDocuments({})).toBe(0);
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
    expect(wallet!.transactions).toHaveLength(0);
  });

  it('never drives a balance negative', async () => {
    await fund(1);

    const attempts = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        ledger.spendCreditAndCreateProposal({
          brandId: brand.profileId,
          creatorId: creator.profileId,
          briefText: 'A brief that is comfortably longer than twenty characters.',
        }),
      ),
    );

    const ok = attempts.filter((a) => a.status === 'fulfilled');
    expect(ok).toHaveLength(1);

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
  });
});

describe('race condition — Section 10', () => {
  it('lets exactly one of two simultaneous sends succeed against one credit', async () => {
    await fund(1);

    const [a, b] = await Promise.all([send(), send()]);

    const statuses = [a.status, b.status].sort();
    // One created, one refused for want of credit. Never two 201s.
    expect(statuses).toEqual([201, 402]);

    expect(await Proposal.countDocuments({ brandId: brand.profileId })).toBe(1);

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
    expect(wallet!.transactions.filter((t) => t.type === 'spend')).toHaveLength(1);
  });

  it('holds under ten concurrent sends against three credits', async () => {
    await fund(3);

    const results = await Promise.all(Array.from({ length: 10 }, () => send()));
    const created = results.filter((r) => r.status === 201);

    expect(created).toHaveLength(3);
    expect(await Proposal.countDocuments({ brandId: brand.profileId })).toBe(3);

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
    expect(wallet!.transactions.filter((t) => t.type === 'spend')).toHaveLength(3);
  });
});

describe('POST /api/proposals', () => {
  it('creates a proposal and reports the remaining balance', async () => {
    await fund(5);
    const res = await send();

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('sent');
    expect(res.body.creditsRemaining).toBe(4);
  });

  it('answers 402 when the wallet is empty', async () => {
    await fund(0);
    const res = await send();

    expect(res.status).toBe(402);
    expect(res.body.error.code).toBe('INSUFFICIENT_CREDITS');
  });

  it('does not spend a credit on a proposal to a creator who does not exist', async () => {
    await fund(2);

    const res = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({
        creatorId: '507f1f77bcf86cd799439011',
        briefText: 'A brief that is comfortably longer than twenty characters.',
      });

    expect(res.status).toBe(404);
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(2);
  });

  it('rejects a brief shorter than the minimum without charging', async () => {
    await fund(2);

    const res = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({ creatorId: creator.profileId, briefText: 'too short' });

    expect(res.status).toBe(400);
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(2);
    expect(await Proposal.countDocuments({})).toBe(0);
  });

  it('rejects a malformed creator id before touching the wallet', async () => {
    await fund(2);

    const res = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({ creatorId: 'nope', briefText: 'A brief that is comfortably longer than twenty.' });

    expect(res.status).toBe(400);
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(2);
  });
});

describe('GET /api/credits/balance', () => {
  it('returns the balance and recent ledger entries', async () => {
    await fund(2);
    await send();

    const res = await request(app).get('/api/credits/balance').set('Authorization', brand.auth);

    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(1);
    expect(res.body.transactions[0].type).toBe('spend');
    expect(res.body.transactions[0].amount).toBe(1);
  });
});

describe('GET /api/proposals', () => {
  it('returns only this brand’s proposals', async () => {
    await fund(2);
    await send('This is the first brand proposal, long enough to pass validation.');

    const otherBrand = await makeBrand(`other-${Date.now()}@test.dev`);
    await CreditWallet.updateOne({ brandId: otherBrand.profileId }, { $set: { balance: 2 } });
    await request(app)
      .post('/api/proposals')
      .set('Authorization', otherBrand.auth)
      .send({
        creatorId: creator.profileId,
        briefText: 'A different brand entirely, also long enough to validate.',
      });

    const res = await request(app).get('/api/proposals').set('Authorization', brand.auth);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.proposals[0].briefText).toContain('first brand proposal');
  });

  it('carries a masked creator summary and no contact', async () => {
    await fund(1);
    await send();

    const res = await request(app).get('/api/proposals').set('Authorization', brand.auth);
    const proposal = res.body.proposals[0];

    expect(proposal.creator.displayName).toBe('Test Creator');
    expect(proposal.creator.tier).toBe('nano');
    expect(proposal.contact).toBeNull();

    const raw = JSON.stringify(res.body);
    expect(raw).not.toContain('98301');
    expect(raw).not.toContain('private@creator.test');
    expect(raw).not.toContain('secret.handle');
  });

  it('filters by status', async () => {
    await fund(2);
    await send();

    const sent = await request(app).get('/api/proposals?status=sent').set('Authorization', brand.auth);
    expect(sent.body.total).toBe(1);

    const accepted = await request(app)
      .get('/api/proposals?status=accepted')
      .set('Authorization', brand.auth);
    expect(accepted.body.total).toBe(0);
  });
});
