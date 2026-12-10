import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, serveLocal, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Portal completion (2026-12-11): brand settings, mutual-opt-in outreach (D03),
 * the thread list, KYC documents, social OAuth start, and DPDP account
 * self-service (password, export, delete).
 */

let app: Server;
let brand: TestActor;
let creator: TestActor;
let admin: TestActor;

let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let Proposal: typeof import('../src/models/Proposal').Proposal;
let AuditLog: typeof import('../src/models/AuditLog').AuditLog;

const PASSWORD = 'correct-horse-battery';
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const BRIEF = 'Launch reel for our new Kolkata outlet, two posts and three stories.';

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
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
  creator = await makeCreator();
  admin = await makeAdmin();
});

const as = (who: TestActor | null, method: 'get' | 'post' | 'patch' | 'delete', path: string) => {
  const r = request(app)[method](path);
  return who ? r.set('Authorization', who.auth) : r;
};

const fund = (credits: number, who: TestActor = brand) =>
  CreditWallet.updateOne(
    { brandId: who.profileId },
    {
      $set: { balance: credits, reserved: 0 },
      $push: { transactions: { type: 'grant', amount: credits, createdAt: new Date() } },
    },
  );

let keySeq = 0;
const send = (by: TestActor = brand, to: TestActor = creator) =>
  as(by, 'post', '/api/proposals')
    .set('Idempotency-Key', `portal-${Date.now()}-${++keySeq}`)
    .send({ creatorId: to.profileId, briefText: BRIEF });

const upload = (who: TestActor = creator, body: Buffer = PDF) =>
  as(who, 'post', '/api/verification/documents')
    .set('Content-Type', 'application/octet-stream')
    .set('X-File-Name', 'pan.pdf')
    .send(body);

/* ------------------------------------------------------------ brand profile -- */

describe('brand settings', () => {
  it('reads and updates the company profile, including the outreach switch', async () => {
    const before = await as(brand, 'get', '/api/brand/profile');
    expect(before.status).toBe(200);
    expect(before.body).toMatchObject({ companyName: 'Test Brand', openToCreatorOutreach: true });

    const patched = await as(brand, 'patch', '/api/brand/profile').send({
      companyName: 'Mishti Co.',
      gstNumber: '19AABCU9603R1ZM',
      openToCreatorOutreach: false,
    });
    expect(patched.status).toBe(200);
    expect(patched.body).toMatchObject({
      companyName: 'Mishti Co.',
      gstNumber: '19AABCU9603R1ZM',
      openToCreatorOutreach: false,
    });

    const cleared = await as(brand, 'patch', '/api/brand/profile').send({ gstNumber: '' });
    expect(cleared.body.gstNumber).toBeNull();
  });

  it('rejects a malformed GSTIN and any field outside the allowlist', async () => {
    expect((await as(brand, 'patch', '/api/brand/profile').send({ gstNumber: 'NOT-A-GSTIN' })).status).toBe(400);
    expect((await as(brand, 'patch', '/api/brand/profile').send({ userId: creator.userId })).status).toBe(400);
  });

  it('is brand-only', async () => {
    expect((await as(creator, 'get', '/api/brand/profile')).status).toBe(403);
    expect((await as(admin, 'patch', '/api/brand/profile').send({})).status).toBe(403);
    expect((await as(null, 'get', '/api/brand/profile')).status).toBe(401);
  });
});

/* ----------------------------------------------------- outreach (D03) ---- */

describe('mutual opt-in outreach', () => {
  it('lists only brands that opted in, and only company / city / industry', async () => {
    const closed = await makeBrand(undefined, { openToCreatorOutreach: false });
    const res = await as(creator, 'get', '/api/brands');
    expect(res.status).toBe(200);
    const ids = res.body.brands.map((b: { id: string }) => b.id);
    expect(ids).toContain(brand.profileId);
    expect(ids).not.toContain(closed.profileId);
    expect(Object.keys(res.body.brands[0]).sort()).toEqual(
      ['city', 'companyName', 'id', 'industryCategory', 'myRequest'].sort(),
    );
    expect(JSON.stringify(res.body)).not.toContain('@test.dev');
  });

  it('refuses outreach to a brand that has not opted in (404, no probing)', async () => {
    const closed = await makeBrand(undefined, { openToCreatorOutreach: false });
    const res = await as(creator, 'post', '/api/contact-requests').send({
      brandId: closed.profileId,
      messageText: 'Hi! I make food reels in Kolkata and would love to work with you.',
    });
    expect(res.status).toBe(404);
  });

  it('brand decline re-locks the chat and cannot be reopened by the creator', async () => {
    const opened = await as(creator, 'post', '/api/contact-requests').send({
      brandId: brand.profileId,
      messageText: 'Hi! I make food reels in Kolkata and would love to work with you.',
    });
    expect(opened.status).toBe(201);
    const id = opened.body.contactRequestId;

    const chat = await as(brand, 'post', `/api/chat/contact-request/${id}/messages`).send({ text: 'Hello!' });
    expect(chat.status).toBe(201);

    const dec = await as(brand, 'post', `/api/contact-requests/${id}/decline`);
    expect(dec.status).toBe(200);
    expect(dec.body.status).toBe('declined');

    const after = await as(creator, 'post', `/api/chat/contact-request/${id}/messages`).send({ text: 'Still there?' });
    expect(after.status).toBe(403);

    const again = await as(creator, 'post', '/api/contact-requests').send({
      brandId: brand.profileId,
      messageText: 'Trying again with a different pitch for your next launch.',
    });
    expect(again.status).toBe(409);

    const mine = await as(creator, 'get', '/api/contact-requests/mine');
    expect(mine.body.requests[0]).toMatchObject({ status: 'declined', brand: { companyName: 'Test Brand' } });
  });

  it('another brand cannot decline this request (404)', async () => {
    const opened = await as(creator, 'post', '/api/contact-requests').send({
      brandId: brand.profileId,
      messageText: 'Hi! I make food reels in Kolkata and would love to work with you.',
    });
    const other = await makeBrand();
    const res = await as(other, 'post', `/api/contact-requests/${opened.body.contactRequestId}/decline`);
    expect(res.status).toBe(404);
  });

  it('RBAC: brand directory is creator-only; decline is brand-only', async () => {
    expect((await as(brand, 'get', '/api/brands')).status).toBe(403);
    expect((await as(null, 'get', '/api/brands')).status).toBe(401);
    expect((await as(creator, 'post', `/api/contact-requests/${brand.profileId}/decline`)).status).toBe(403);
  });
});

/* --------------------------------------------------------------- threads ---- */

describe('thread list', () => {
  it('lists unlocked threads for both parties with names only — never contact', async () => {
    await fund(1);
    const sent = await send();
    await as(creator, 'post', `/api/proposals/${sent.body.proposalId}/accept`);
    await as(creator, 'post', `/api/chat/proposal/${sent.body.proposalId}/messages`).send({ text: 'Thanks for the brief!' });
    await as(creator, 'post', '/api/contact-requests').send({
      brandId: brand.profileId,
      messageText: 'Also keen on your festive campaign — happy to share ideas.',
    });

    const b = await as(brand, 'get', '/api/threads');
    expect(b.status).toBe(200);
    expect(b.body.threads).toHaveLength(2);
    const proposalThread = b.body.threads.find((x: { threadType: string }) => x.threadType === 'proposal');
    expect(proposalThread).toMatchObject({
      counterpart: { name: 'Test Creator', tier: 'nano' },
      lastMessage: { text: 'Thanks for the brief!', fromMe: false },
    });
    const text = JSON.stringify(b.body);
    expect(text).not.toContain('98301');
    expect(text).not.toContain('private@creator.test');
    expect(text).not.toContain('secret.handle');

    const c = await as(creator, 'get', '/api/threads');
    expect(c.body.threads.every((x: { counterpart: { name: string } }) => x.counterpart.name === 'Test Brand')).toBe(true);
  });

  it('does not list a sent, countered or declined proposal', async () => {
    await fund(1);
    await send();
    expect((await as(brand, 'get', '/api/threads')).body.threads).toHaveLength(0);
    expect((await as(admin, 'get', '/api/threads')).status).toBe(403);
  });
});

/* ------------------------------------------------------------------- KYC ---- */

describe('KYC documents', () => {
  it('accepts a real PDF and refuses bytes that are not PDF / JPEG / PNG', async () => {
    const ok = await upload();
    expect(ok.status).toBe(201);
    expect(ok.body.key).toMatch(/^kyc:[a-f0-9]{24}$/);
    expect(ok.body.mime).toBe('application/pdf');

    const fake = await upload(creator, Buffer.from('<html>not a pdf</html>'));
    expect(fake.status).toBe(400);
  });

  it('one creator cannot apply with another creator’s document', async () => {
    const theirs = (await upload()).body.key;
    const other = await makeCreator();
    const res = await as(other, 'post', '/api/verification').send({ kycDocs: [theirs] });
    expect(res.status).toBe(400);
  });

  it('admin reads an attached document and the read is audited; nobody else can', async () => {
    const key = (await upload()).body.key;
    const applied = await as(creator, 'post', '/api/verification').send({ kycDocs: [key] });
    expect(applied.status).toBe(201);

    const status = await as(creator, 'get', '/api/verification');
    expect(status.body.latest.status).toBe('pending');
    expect(status.body.documents[0]).toMatchObject({ key, attached: true });

    // Attached documents can no longer be pulled back.
    expect((await as(creator, 'delete', `/api/verification/documents/${key}`)).status).toBe(409);

    const list = await as(admin, 'get', `/api/admin/verification/${applied.body.id}/documents`);
    expect(list.body.documents[0]).toMatchObject({ key, mime: 'application/pdf' });

    const file = await as(admin, 'get', `/api/admin/verification/${applied.body.id}/documents/${key}`);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toContain('application/pdf');
    expect(await AuditLog.countDocuments({ action: 'verification.document.view' })).toBe(1);

    expect((await as(creator, 'get', `/api/admin/verification/${applied.body.id}/documents/${key}`)).status).toBe(403);
    expect((await as(brand, 'post', '/api/verification/documents').send(PDF)).status).toBe(403);
  });
});

/* ------------------------------------------------------- social OAuth start -- */

describe('social connect start', () => {
  const state = 'a'.repeat(32);
  it('builds a read-only Instagram authorize URL back to a Creefi origin', async () => {
    const res = await as(creator, 'get', '/api/social-accounts/authorize-url').query({
      platform: 'instagram',
      redirectUri: 'http://localhost:3000/creator/connect/callback',
      state,
    });
    expect(res.status).toBe(200);
    const url = new URL(res.body.url);
    expect(url.hostname).toBe('www.instagram.com');
    expect(url.searchParams.get('scope')).toBe('instagram_business_basic');
    expect(url.searchParams.get('state')).toBe(state);
  });

  it('refuses a redirect to a foreign origin, and says when YouTube is not set up', async () => {
    const foreign = await as(creator, 'get', '/api/social-accounts/authorize-url').query({
      platform: 'instagram',
      redirectUri: 'https://evil.example/cb',
      state,
    });
    expect(foreign.status).toBe(400);
    const yt = await as(creator, 'get', '/api/social-accounts/authorize-url').query({
      platform: 'youtube',
      redirectUri: 'http://localhost:3000/creator/connect/callback',
      state,
    });
    expect(yt.status).toBe(503);
  });
});

/* ------------------------------------------------------------ account / DPDP -- */

describe('account self-service', () => {
  it('changes the password only with the current one', async () => {
    const wrong = await as(creator, 'post', '/api/account/password').send({
      currentPassword: 'not-my-password',
      newPassword: 'a-brand-new-passphrase',
    });
    expect(wrong.status).toBe(401);

    const ok = await as(creator, 'post', '/api/account/password').send({
      currentPassword: PASSWORD,
      newPassword: 'a-brand-new-passphrase',
    });
    expect(ok.status).toBe(200);

    const { User } = await import('../src/models/User');
    const email = (await User.findById(creator.userId))!.email;
    const login = await request(app).post('/api/auth/login').send({ email, password: 'a-brand-new-passphrase' });
    expect(login.status).toBe(200);
  });

  it('export carries the creator’s own gated fields, but a brand never sees a creator’s', async () => {
    const mine = await as(creator, 'get', '/api/account/export');
    expect(mine.status).toBe(200);
    expect(mine.headers['content-disposition']).toContain('attachment');
    expect(mine.body.profile.phone).toBe('+91 98301 00000');

    await fund(1);
    await send();
    const theirs = await as(brand, 'get', '/api/account/export');
    expect(theirs.body.proposalsSent[0].creator).toBe('Test Creator');
    const text = JSON.stringify(theirs.body);
    expect(text).not.toContain('98301');
    expect(text).not.toContain('private@creator.test');
  });

  it('creator deletion purges gated fields, returns locked credits, and kills the login', async () => {
    await fund(1);
    const sent = await send();
    expect(sent.status).toBe(201);
    expect(await CreditWallet.findOne({ brandId: brand.profileId }).then((w) => [w!.balance, w!.reserved])).toEqual([0, 1]);
    await upload();

    const refused = await as(creator, 'delete', '/api/account').send({ password: PASSWORD, confirm: 'delete' });
    expect(refused.status).toBe(400);

    const res = await as(creator, 'delete', '/api/account').send({ password: PASSWORD, confirm: 'DELETE' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ deleted: true, requestsClosed: 1, documentsDeleted: 1 });

    // The brand gets its locked credit back.
    expect(await CreditWallet.findOne({ brandId: brand.profileId }).then((w) => [w!.balance, w!.reserved])).toEqual([1, 0]);
    expect((await Proposal.findById(sent.body.proposalId))!.status).toBe('cancelled');

    const raw = await CreatorProfile.findById(creator.profileId).select('+phone +email +payoutDetails').lean();
    expect(raw!.phone).toBeUndefined();
    expect(raw!.email).toBeUndefined();
    expect(raw!.displayName).toBe('Deleted creator');
    expect(raw!.socialAccounts).toHaveLength(0);

    expect((await request(app).get(`/api/creators/${creator.profileId}`)).status).toBe(404);
    const listed = await request(app).get('/api/creators');
    expect(JSON.stringify(listed.body)).not.toContain(creator.profileId);
    expect((await as(creator, 'get', '/api/proposals/inbox')).status).toBe(401);
    expect((await send()).status).toBe(404);
  });

  it('brand deletion cancels its open requests and refuses an admin self-delete', async () => {
    await fund(1);
    const sent = await send();
    const res = await as(brand, 'delete', '/api/account').send({ password: PASSWORD, confirm: 'DELETE' });
    expect(res.status).toBe(200);
    expect((await Proposal.findById(sent.body.proposalId))!.status).toBe('cancelled');
    expect((await as(brand, 'get', '/api/credits/balance')).status).toBe(401);
    expect((await as(creator, 'get', '/api/brands')).body.brands).toHaveLength(0);

    const adminDelete = await as(admin, 'delete', '/api/account').send({ password: PASSWORD, confirm: 'DELETE' });
    expect(adminDelete.status).toBe(403);
  });

  it('a wrong password deletes nothing', async () => {
    const res = await as(creator, 'delete', '/api/account').send({ password: 'nope-nope-nope', confirm: 'DELETE' });
    expect(res.status).toBe(401);
    expect((await CreatorProfile.findById(creator.profileId))!.displayName).toBe('Test Creator');
  });
});
