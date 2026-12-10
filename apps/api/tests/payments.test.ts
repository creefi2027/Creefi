import crypto from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { CREDIT_PACKS, ESCROW_FEE_PAISE, withGst } from '@creefi/shared-types';
import { clearDb, startTestDb, stopTestDb, stubEnv, useLegacyV1Flags } from './setup';
import { makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Sprint 5 — payments. CLAUDE.md Section 6.7 and Rule 4.
 *
 * The gateway is stubbed: what is under test is Creefi's contract — signatures
 * verified, fulfilment idempotent, money in integer paise, no commission — not
 * Razorpay's API.
 */

let app: Express;
let brand: TestActor;
let creator: TestActor;

let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let PaymentOrder: typeof import('../src/models/PaymentOrder').PaymentOrder;
let Invoice: typeof import('../src/models/Invoice').Invoice;
let Subscription: typeof import('../src/models/Subscription').Subscription;
let Deal: typeof import('../src/models/Deal').Deal;
let Proposal: typeof import('../src/models/Proposal').Proposal;
let gateway: typeof import('../src/services/payments/gateway');

let orderCounter = 0;

const stubGateway = () => {
  orderCounter = 0;
  gateway.setGatewayForTesting({
    createOrder: vi.fn(async ({ amountPaise }) => {
      orderCounter += 1;
      return {
        id: `order_stub_${orderCounter}`,
        amount: amountPaise,
        currency: 'INR',
        status: 'created',
      };
    }),
  });
};

const signPayment = (orderId: string, paymentId: string) =>
  crypto.createHmac('sha256', 'rzp_test_secret').update(`${orderId}|${paymentId}`).digest('hex');

const signWebhook = (body: string) =>
  crypto.createHmac('sha256', 'rzp_test_webhook_secret').update(body).digest('hex');

beforeAll(async () => {
  stubEnv();
  useLegacyV1Flags(); // covers the V1 rollback paths; adopted defaults: protectedCredits.test.ts
  await startTestDb();
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ PaymentOrder } = await import('../src/models/PaymentOrder'));
  ({ Invoice } = await import('../src/models/Invoice'));
  ({ Subscription } = await import('../src/models/Subscription'));
  ({ Deal } = await import('../src/models/Deal'));
  ({ Proposal } = await import('../src/models/Proposal'));
  gateway = await import('../src/services/payments/gateway');
  const { createApp } = await import('../src/app');
  app = createApp();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  creator = await makeCreator();
  stubGateway();
});

afterEach(() => {
  gateway.resetGateway();
});

const buy = (packId = 'growth') =>
  request(app).post('/api/credits/purchase').set('Authorization', brand.auth).send({ packId });

const confirm = (orderId: string, paymentId = 'pay_stub_1', signature?: string) =>
  request(app)
    .post('/api/payments/confirm')
    .set('Authorization', brand.auth)
    .send({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: signature ?? signPayment(orderId, paymentId),
    });

/* ------------------------------------------------------------- pricing ---- */

describe('pricing', () => {
  it('adds GST on top of the listed price, in integer paise', () => {
    const growth = CREDIT_PACKS.find((p) => p.id === 'growth')!;
    const quote = withGst(growth.pricePaise);

    expect(growth.pricePaise).toBe(399_900);
    expect(quote.gstPaise).toBe(71_982);
    expect(quote.totalPaise).toBe(471_882);
    expect(Number.isInteger(quote.totalPaise)).toBe(true);
  });

  it('refuses a non-integer subtotal rather than rounding silently', () => {
    expect(() => withGst(100.5)).toThrow(RangeError);
  });

  it('serves the catalogue so the UI never hardcodes a price', async () => {
    const res = await request(app).get('/api/pricing').set('Authorization', brand.auth);
    expect(res.status).toBe(200);
    expect(res.body.packs).toHaveLength(3);
    expect(res.body.escrowFeePaise).toBe(ESCROW_FEE_PAISE);
  });
});

/* -------------------------------------------------------------- orders ---- */

describe('credit pack checkout', () => {
  it('opens an order priced from the server catalogue', async () => {
    const res = await buy('growth');

    expect(res.status).toBe(201);
    expect(res.body.amountPaise).toBe(471_882);
    expect(res.body.keyId).toBe('rzp_test_key');
    // The secret must never appear in a response.
    expect(JSON.stringify(res.body)).not.toContain('rzp_test_secret');
  });

  it('ignores any amount the client tries to send', async () => {
    const res = await request(app)
      .post('/api/credits/purchase')
      .set('Authorization', brand.auth)
      .send({ packId: 'growth', amountPaise: 1, pricePaise: 1 });

    expect(res.status).toBe(201);
    expect(res.body.amountPaise).toBe(471_882);
  });

  it('rejects an unknown pack', async () => {
    const res = await buy('free-lunch');
    expect(res.status).toBe(400);
  });

  it('credits nothing before the payment is confirmed', async () => {
    await buy('growth');
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
  });
});

/* ---------------------------------------------------------- signatures ---- */

describe('signature verification — Section 6.7 rule 1', () => {
  it('refuses a forged confirmation', async () => {
    const order = await buy('starter');

    const res = await confirm(order.body.razorpayOrderId, 'pay_forged', 'not-a-real-signature');

    expect(res.status).toBe(403);
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
  });

  it('refuses a signature computed over a different order', async () => {
    const order = await buy('starter');
    const wrong = signPayment('order_someone_else', 'pay_1');

    const res = await confirm(order.body.razorpayOrderId, 'pay_1', wrong);
    expect(res.status).toBe(403);
  });

  it('accepts a correctly signed confirmation', async () => {
    const order = await buy('starter');
    const res = await confirm(order.body.razorpayOrderId);

    expect(res.status).toBe(200);
    expect(res.body.creditsAdded).toBe(10);
  });

  it('refuses to let one brand confirm another brand’s order', async () => {
    const order = await buy('starter');
    const attacker = await makeBrand(`attacker-${Date.now()}@test.dev`);

    const res = await request(app)
      .post('/api/payments/confirm')
      .set('Authorization', attacker.auth)
      .send({
        razorpayOrderId: order.body.razorpayOrderId,
        razorpayPaymentId: 'pay_1',
        razorpaySignature: signPayment(order.body.razorpayOrderId, 'pay_1'),
      });

    expect(res.status).toBe(403);
    const wallet = await CreditWallet.findOne({ brandId: attacker.profileId });
    expect(wallet!.balance).toBe(0);
  });

  it('refuses an unsigned webhook', async () => {
    const body = JSON.stringify({ event: 'payment.captured' });
    const res = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .send(body);

    expect(res.status).toBe(400);
  });

  it('refuses a webhook signed with the wrong secret', async () => {
    const body = JSON.stringify({ event: 'payment.captured' });
    const bad = crypto.createHmac('sha256', 'guessed').update(body).digest('hex');

    const res = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', bad)
      .send(body);

    expect(res.status).toBe(400);
  });
});

/* --------------------------------------------------------- idempotency ---- */

describe('idempotent fulfilment — Section 6.7 rule 2', () => {
  it('credits once when the same confirmation is replayed', async () => {
    const order = await buy('growth');
    const id = order.body.razorpayOrderId;

    const first = await confirm(id);
    const second = await confirm(id);

    expect(first.body.creditsAdded).toBe(50);
    expect(second.body.alreadyFulfilled).toBe(true);
    expect(second.body.creditsAdded).toBe(0);

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(50);
    expect(wallet!.transactions.filter((t) => t.type === 'purchase')).toHaveLength(1);
  });

  it('credits once when confirm and webhook both fire', async () => {
    const order = await buy('starter');
    const id = order.body.razorpayOrderId;

    await confirm(id, 'pay_abc');

    const body = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { order_id: id, id: 'pay_abc' } } },
    });
    const hook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signWebhook(body))
      .send(body);

    expect(hook.status).toBe(200);

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(10);
  });

  it('holds under five concurrent deliveries of the same event', async () => {
    const order = await buy('growth');
    const id = order.body.razorpayOrderId;

    const results = await Promise.all(Array.from({ length: 5 }, () => confirm(id, 'pay_race')));
    const credited = results.filter((r) => r.body.creditsAdded > 0);

    expect(credited).toHaveLength(1);

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(50);
  });

  it('issues exactly one invoice per payment', async () => {
    const order = await buy('growth');
    const id = order.body.razorpayOrderId;

    await confirm(id);
    await confirm(id);

    expect(await Invoice.countDocuments({})).toBe(1);
  });

  it('marks a failed payment without crediting anything', async () => {
    const order = await buy('starter');
    const id = order.body.razorpayOrderId;

    const body = JSON.stringify({
      event: 'payment.failed',
      payload: { payment: { entity: { order_id: id, id: 'pay_dead' } } },
    });
    await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', signWebhook(body))
      .send(body);

    const stored = await PaymentOrder.findOne({ razorpayOrderId: id });
    expect(stored!.status).toBe('failed');

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(0);
  });
});

/* ------------------------------------------------------------- invoices ---- */

describe('GST invoicing', () => {
  it('reconciles to the money that actually moved', async () => {
    const order = await buy('growth');
    await confirm(order.body.razorpayOrderId);

    const invoice = await Invoice.findOne({});
    expect(invoice!.totalPaise).toBe(471_882);
    expect(invoice!.subtotalPaise + invoice!.gstPaise).toBe(invoice!.totalPaise);
    expect(invoice!.gstRate).toBe(18);
  });

  it('numbers invoices sequentially within the financial year', async () => {
    const first = await buy('starter');
    await confirm(first.body.razorpayOrderId, 'pay_1');

    const second = await buy('growth');
    await confirm(second.body.razorpayOrderId, 'pay_2');

    const numbers = (await Invoice.find({}).sort({ issuedAt: 1 })).map((i) => i.invoiceNumber);
    expect(numbers[0]).toMatch(/^CRF\/\d{4}-\d{2}\/000001$/);
    expect(numbers[1]).toMatch(/^CRF\/\d{4}-\d{2}\/000002$/);
  });

  it('lists a brand’s own invoices only', async () => {
    const order = await buy('starter');
    await confirm(order.body.razorpayOrderId);

    const mine = await request(app).get('/api/invoices').set('Authorization', brand.auth);
    expect(mine.body.invoices).toHaveLength(1);

    const other = await makeBrand(`other-${Date.now()}@test.dev`);
    const theirs = await request(app).get('/api/invoices').set('Authorization', other.auth);
    expect(theirs.body.invoices).toHaveLength(0);
  });
});

/* -------------------------------------------------------- subscriptions ---- */

describe('subscription checkout', () => {
  it('activates the plan and drops in the first month of credits', async () => {
    const checkout = await request(app)
      .post('/api/subscriptions/checkout')
      .set('Authorization', brand.auth)
      .send({ plan: 'growth' });

    expect(checkout.status).toBe(201);
    await confirm(checkout.body.razorpayOrderId);

    const subscription = await Subscription.findOne({ brandId: brand.profileId });
    expect(subscription!.plan).toBe('growth');
    expect(subscription!.status).toBe('active');

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(60);
  });

  it('rejects an unknown plan', async () => {
    const res = await request(app)
      .post('/api/subscriptions/checkout')
      .set('Authorization', brand.auth)
      .send({ plan: 'platinum' });

    expect(res.status).toBe(400);
  });
});

/* --------------------------------------------------------------- escrow ---- */

describe('optional escrow — Rule 4', () => {
  const acceptedProposal = async () => {
    await CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: 5 } });
    const sent = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({ creatorId: creator.profileId, briefText: BRIEF });
    await request(app)
      .post(`/api/proposals/${sent.body.proposalId}/accept`)
      .set('Authorization', creator.auth)
      .send({});
    return sent.body.proposalId as string;
  };

  const BRIEF = 'A brief that is comfortably longer than twenty characters.';

  it('charges a FLAT fee that does not scale with the deal', async () => {
    const proposalId = await acceptedProposal();

    const small = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId, amountPaise: 500_000 });

    expect(small.body.quote.feePaise).toBe(ESCROW_FEE_PAISE);

    await Deal.deleteMany({});
    const large = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId, amountPaise: 50_000_000 });

    // A hundredfold deal, the same fee. This is what Rule 4 requires: no cut of
    // the deal's value, under any name.
    expect(large.body.quote.feePaise).toBe(ESCROW_FEE_PAISE);
    expect(large.body.quote.feePaise).toBe(small.body.quote.feePaise);
  });

  it('refuses escrow on a proposal that has not been accepted', async () => {
    await CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: 5 } });
    const sent = await request(app)
      .post('/api/proposals')
      .set('Authorization', brand.auth)
      .send({ creatorId: creator.profileId, briefText: BRIEF });

    const res = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId: sent.body.proposalId, amountPaise: 500_000 });

    expect(res.status).toBe(403);
  });

  it('marks the deal paid on fulfilment and releases on demand', async () => {
    const proposalId = await acceptedProposal();

    const created = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId, amountPaise: 500_000 });

    await confirm(created.body.checkout.razorpayOrderId, 'pay_escrow');

    let deal = await Deal.findById(created.body.dealId);
    expect(deal!.status).toBe('paid');

    const released = await request(app)
      .post(`/api/deals/${created.body.dealId}/release`)
      .set('Authorization', brand.auth)
      .send({});

    expect(released.status).toBe(200);
    deal = await Deal.findById(created.body.dealId);
    expect(deal!.status).toBe('released');
  });

  it('refuses to release a deal that was never paid', async () => {
    const proposalId = await acceptedProposal();
    const created = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId, amountPaise: 500_000 });

    const res = await request(app)
      .post(`/api/deals/${created.body.dealId}/release`)
      .set('Authorization', brand.auth)
      .send({});

    expect(res.status).toBe(409);
  });

  it('refuses escrow on another brand’s proposal', async () => {
    const proposalId = await acceptedProposal();
    const attacker = await makeBrand(`attacker2-${Date.now()}@test.dev`);

    const res = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', attacker.auth)
      .send({ proposalId, amountPaise: 500_000 });

    expect(res.status).toBe(403);
  });

  it('never records a commission field on a deal', async () => {
    const proposalId = await acceptedProposal();
    const created = await request(app)
      .post('/api/deals/escrow')
      .set('Authorization', brand.auth)
      .send({ proposalId, amountPaise: 500_000 });

    const deal = await Deal.findById(created.body.dealId);
    const raw = JSON.stringify(deal!.toObject());
    expect(raw).not.toContain('commission');
    expect(await Proposal.countDocuments({ _id: proposalId })).toBe(1);
  });
});

describe('retry after failed attempt — R07 gap G1', () => {
  it('a successful retry on the same order still grants credits, once', async () => {
    const order = await buy('starter');
    const id = order.body.razorpayOrderId;
    const send = (payload: object) => {
      const body = JSON.stringify(payload);
      return request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('x-razorpay-signature', signWebhook(body))
        .send(body);
    };

    await send({
      event: 'payment.failed',
      payload: { payment: { entity: { order_id: id, id: 'pay_attempt_1' } } },
    });
    expect((await PaymentOrder.findOne({ razorpayOrderId: id }))!.status).toBe('failed');

    const captured = {
      event: 'payment.captured',
      payload: { payment: { entity: { order_id: id, id: 'pay_attempt_2' } } },
    };
    await send(captured);
    await send(captured); // Razorpay redelivery

    const stored = await PaymentOrder.findOne({ razorpayOrderId: id });
    expect(stored!.status).toBe('fulfilled');
    expect(stored!.razorpayPaymentId).toBe('pay_attempt_2');
    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(stored!.creditsGranted);
    expect(wallet!.transactions.filter((t) => t.type === 'purchase')).toHaveLength(1);
  });
});
