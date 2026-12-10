import type { Server } from 'node:http';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv, useLegacyV1Flags, serveLocal } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Sprint 7 — Admin completeness. CLAUDE.md Section 5 and Section 8:
 * full audit log, pricing config, credit ledger view.
 */

let app: Server;
let admin: TestActor;
let brand: TestActor;
let creator: TestActor;

let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let PricingConfig: typeof import('../src/models/PricingConfig').PricingConfig;
let AuditLog: typeof import('../src/models/AuditLog').AuditLog;
let gateway: typeof import('../src/services/payments/gateway');

let orderCounter = 0;

beforeAll(async () => {
  stubEnv();
  useLegacyV1Flags(); // ledger fixtures use V1 spend-on-send; adopted path: protectedCredits.test.ts
  await startTestDb();
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ PricingConfig } = await import('../src/models/PricingConfig'));
  ({ AuditLog } = await import('../src/models/AuditLog'));
  gateway = await import('../src/services/payments/gateway');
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
  orderCounter = 0;
  gateway.setGatewayForTesting({
    createOrder: vi.fn(async ({ amountPaise }) => {
      orderCounter += 1;
      return {
        id: `order_admin_${orderCounter}`,
        amount: amountPaise,
        currency: 'INR',
        status: 'created',
      };
    }),
  });
});

afterEach(() => {
  gateway.resetGateway();
});

const BRIEF = 'A brief that is comfortably longer than twenty characters.';

const fund = (credits: number) =>
  CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: credits } });

const sendProposal = () =>
  request(app)
    .post('/api/proposals')
    .set('Authorization', brand.auth)
    .send({ creatorId: creator.profileId, briefText: BRIEF });

/* --------------------------------------------------------- credit ledger ---- */

describe('credit ledger — PRD 7.4', () => {
  it('traces every spend back to its proposal', async () => {
    await fund(3);
    await sendProposal();

    const res = await request(app).get('/api/admin/credit-ledger').set('Authorization', admin.auth);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);

    const [entry] = res.body.entries;
    expect(entry.type).toBe('spend');
    expect(entry.brandName).toBe('Test Brand');
    expect(entry.refKind).toBe('proposal');
    expect(entry.refDetail).toContain('Test Creator');
    expect(res.body.untraceableSpends).toBe(0);
  });

  it('shows purchases alongside spends, newest first', async () => {
    await fund(2);
    await sendProposal();

    // A fulfilled purchase, so the ledger has both kinds of row.
    const order = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'starter' });

    const crypto = await import('node:crypto');
    const signature = crypto
      .createHmac('sha256', 'rzp_test_secret')
      .update(`${order.body.razorpayOrderId}|pay_1`)
      .digest('hex');

    await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', brand.auth)
      .send({
        razorpayOrderId: order.body.razorpayOrderId,
        razorpayPaymentId: 'pay_1',
        razorpaySignature: signature,
      });

    const res = await request(app).get('/api/admin/credit-ledger').set('Authorization', admin.auth);

    expect(res.body.total).toBe(2);
    expect(res.body.entries[0].type).toBe('purchase');
    expect(res.body.entries[0].refKind).toBe('payment');
    expect(res.body.entries[1].type).toBe('spend');
  });

  it('spans every brand, not just one', async () => {
    await fund(2);
    await sendProposal();

    const other = await makeBrand(`other-${Date.now()}@test.dev`);
    await CreditWallet.updateOne({ brandId: other.profileId }, { $set: { balance: 2 } });
    await request(app)
      .post('/api/proposals')
      .set('Authorization', other.auth)
      .send({ creatorId: creator.profileId, briefText: BRIEF });

    const res = await request(app).get('/api/admin/credit-ledger').set('Authorization', admin.auth);
    expect(res.body.total).toBe(2);
    expect(new Set(res.body.entries.map((e: { brandId: string }) => e.brandId)).size).toBe(2);
  });

  it('paginates', async () => {
    await fund(5);
    for (let i = 0; i < 4; i += 1) await sendProposal();

    const page1 = await request(app)
      .get('/api/admin/credit-ledger?page=1&limit=2')
      .set('Authorization', admin.auth);
    const page2 = await request(app)
      .get('/api/admin/credit-ledger?page=2&limit=2')
      .set('Authorization', admin.auth);

    expect(page1.body.entries).toHaveLength(2);
    expect(page1.body.total).toBe(4);
    expect(page2.body.entries).toHaveLength(2);
  });

  it('carries no gated creator field', async () => {
    await fund(2);
    await sendProposal();

    const res = await request(app).get('/api/admin/credit-ledger').set('Authorization', admin.auth);
    const raw = JSON.stringify(res.body);

    // An admin ledger is not a route to contact details (Section 2).
    expect(raw).not.toContain('98301');
    expect(raw).not.toContain('private@creator.test');
    expect(raw).not.toContain('secret.handle');
  });

  it('is admin-only', async () => {
    expect(
      (await request(app).get('/api/admin/credit-ledger').set('Authorization', brand.auth)).status,
    ).toBe(403);
    expect((await request(app).get('/api/admin/credit-ledger')).status).toBe(401);
  });
});

/* -------------------------------------------------------- pricing config ---- */

describe('pricing config', () => {
  it('seeds from the shared constants on first read', async () => {
    const res = await request(app).get('/api/admin/pricing').set('Authorization', admin.auth);

    expect(res.status).toBe(200);
    expect(res.body.creditPacks).toHaveLength(4);
    expect(res.body.gstRatePercent).toBe(18);
    expect(await PricingConfig.countDocuments({})).toBe(1);
  });

  it('changes what a brand is actually charged', async () => {
    const before = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'starter' });
    expect(before.body.amountPaise).toBe(35_282); // 29900 + 18%

    await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({
        creditPacks: [{ id: 'starter', name: 'Starter', credits: 10, pricePaise: 50_000 }],
      });

    const after = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'starter' });

    // 50000 + 18% = 59000. The compiled-in constant would still say 35282.
    expect(after.body.amountPaise).toBe(59_000);
  });

  it('sells a pack the admin added, and stops selling one it removed', async () => {
    const add = await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({
        creditPacks: [
          { id: 'starter', name: 'Starter', credits: 5, pricePaise: 29_900 },
          { id: 'festive-30', name: 'Festive', credits: 30, pricePaise: 99_900, popular: true },
        ],
      });
    expect(add.status).toBe(200);

    const order = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'festive-30' });
    expect(order.status).toBe(201);
    expect(order.body.amountPaise).toBe(117_882);

    const gone = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'growth' });
    expect(gone.status).toBe(400);

    const store = await request(app).get('/api/pricing');
    expect(store.body.packs.map((p: { id: string }) => p.id)).toEqual(['starter', 'festive-30']);
    expect(store.body.packs[1]).toMatchObject({ popular: true, perks: ['30 proposals', 'Full directory access'] });
    expect(store.body.packs[0].popular).toBe(false);
  });

  it('refuses duplicate pack ids, two highlights and malformed ids', async () => {
    const pack = (id: string, popular?: boolean) => ({
      id,
      name: 'X',
      credits: 5,
      pricePaise: 10_000,
      ...(popular ? { popular } : {}),
    });
    for (const creditPacks of [
      [pack('a'), pack('a')],
      [pack('a', true), pack('b', true)],
      [pack('Not Valid')],
      [{ ...pack('a'), pricePaise: 0 }],
    ]) {
      const res = await request(app)
        .patch('/api/admin/pricing')
        .set('Authorization', admin.auth)
        .send({ creditPacks });
      expect(res.status).toBe(400);
    }
  });

  it('changes the storefront at the same moment as the checkout', async () => {
    await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({
        creditPacks: [{ id: 'starter', name: 'Starter', credits: 10, pricePaise: 50_000 }],
      });

    const storefront = await request(app).get('/api/pricing').set('Authorization', brand.auth);
    expect(storefront.body.packs[0].totalPaise).toBe(59_000);
  });

  it('applies a GST change to the invoice as well as the price', async () => {
    await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({ gstRatePercent: 5 });

    const order = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'starter' });

    expect(order.body.amountPaise).toBe(31_395); // 29900 + 5%

    const crypto = await import('node:crypto');
    const signature = crypto
      .createHmac('sha256', 'rzp_test_secret')
      .update(`${order.body.razorpayOrderId}|pay_gst`)
      .digest('hex');

    await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', brand.auth)
      .send({
        razorpayOrderId: order.body.razorpayOrderId,
        razorpayPaymentId: 'pay_gst',
        razorpaySignature: signature,
      });

    const invoices = await request(app).get('/api/invoices').set('Authorization', brand.auth);
    const invoice = invoices.body.invoices[0];

    expect(invoice.gstRate).toBe(5);
    expect(invoice.subtotalPaise + invoice.gstPaise).toBe(invoice.totalPaise);
  });

  it('refuses a non-integer paise amount', async () => {
    const res = await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({ escrowFeePaise: 99.5 });

    expect(res.status).toBe(400);
  });

  it('refuses an unknown field', async () => {
    const res = await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({ secretDiscount: 100 });

    expect(res.status).toBe(400);
  });

  it('records the previous prices in the audit trail', async () => {
    await request(app)
      .patch('/api/admin/pricing')
      .set('Authorization', admin.auth)
      .send({ escrowFeePaise: 19_900 });

    const log = await AuditLog.findOne({ action: 'pricing.update' });
    expect(log).not.toBeNull();

    const metadata = log!.metadata as { previous: { escrowFeePaise: number } };
    // "I was charged X" needs an answer that survives the next edit.
    expect(metadata.previous.escrowFeePaise).toBe(9_900);
  });

  it('is admin-only', async () => {
    expect(
      (
        await request(app)
          .patch('/api/admin/pricing')
          .set('Authorization', brand.auth)
          .send({ escrowFeePaise: 1 })
      ).status,
    ).toBe(403);
  });
});
