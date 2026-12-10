import type { Server } from 'node:http';
import request from 'supertest';
import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv, useLegacyV1Flags, serveLocal } from './setup';
import { makeAdmin, makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Sprint 4 — the gate. CLAUDE.md Sections 2, 6.4 and 6.5.
 *
 * Two separate guarantees are under test and must not be confused:
 *   unlocked  — the pair may exchange messages
 *   revealed  — the brand may see contact details
 * Accepting a proposal does the first. Only a ContactReveal does the second.
 */

let app: Server;
let brand: TestActor;
let otherBrand: TestActor;
let creator: TestActor;
let admin: TestActor;

let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let CreditWallet: typeof import('../src/models/CreditWallet').CreditWallet;
let ContactReveal: typeof import('../src/models/ContactReveal').ContactReveal;

beforeAll(async () => {
  stubEnv();
  useLegacyV1Flags(); // covers the V1 rollback paths; adopted defaults: protectedCredits.test.ts
  await startTestDb();
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
  ({ CreditWallet } = await import('../src/models/CreditWallet'));
  ({ ContactReveal } = await import('../src/models/ContactReveal'));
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
  await CreditWallet.updateOne({ brandId: brand.profileId }, { $set: { balance: 10 } });
});

const BRIEF = 'A brief that is comfortably longer than twenty characters.';

async function sendProposal(actor: TestActor = brand): Promise<string> {
  const res = await request(app)
    .post('/api/proposals')
    .set('Authorization', actor.auth)
    .send({ creatorId: creator.profileId, briefText: BRIEF });
  return res.body.proposalId as string;
}

const accept = (id: string) =>
  request(app).post(`/api/proposals/${id}/accept`).set('Authorization', creator.auth).send({});

const brandProposals = (actor: TestActor = brand) =>
  request(app).get('/api/proposals').set('Authorization', actor.auth);

/* ------------------------------------------------------ accept / decline ---- */

describe('accept and decline', () => {
  it('accepting unlocks chat', async () => {
    const id = await sendProposal();
    const res = await accept(id);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('accepted');
    expect(res.body.chatUnlocked).toBe(true);

    const chat = await request(app)
      .get(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', brand.auth);
    expect(chat.status).toBe(200);
  });

  it('accepting alone reveals nothing when auto-share is off', async () => {
    const id = await sendProposal();
    const res = await accept(id);

    expect(res.body.autoShared).toBe(false);
    expect(res.body.sharedFields).toEqual([]);

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toBeNull();
  });

  it('declining closes the thread and refunds nothing', async () => {
    const id = await sendProposal();

    const res = await request(app)
      .post(`/api/proposals/${id}/decline`)
      .set('Authorization', creator.auth)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('declined');

    const wallet = await CreditWallet.findOne({ brandId: brand.profileId });
    expect(wallet!.balance).toBe(9);

    const chat = await request(app)
      .get(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', brand.auth);
    expect(chat.status).toBe(403);
  });

  it('refuses a second response to the same proposal', async () => {
    const id = await sendProposal();
    await accept(id);

    const again = await accept(id);
    expect(again.status).toBe(409);

    const decline = await request(app)
      .post(`/api/proposals/${id}/decline`)
      .set('Authorization', creator.auth)
      .send({});
    expect(decline.status).toBe(409);
  });

  it('refuses a creator answering someone else’s proposal', async () => {
    const id = await sendProposal();
    const stranger = await makeCreator({ email: `stranger-${Date.now()}@test.dev` });

    const res = await request(app)
      .post(`/api/proposals/${id}/accept`)
      .set('Authorization', stranger.auth)
      .send({});
    // 404, not 403: someone else's proposal is reported as missing so ids
    // cannot be probed for existence (security review 2026-12-10, V2 §10).
    expect(res.status).toBe(404);
  });
});

/* ----------------------------------------------------------- auto-share ---- */

describe('auto-share on accept — Section 6.4', () => {
  it('fires for a nano creator who opted in', async () => {
    await CreatorProfile.updateOne(
      { _id: creator.profileId },
      { $set: { autoShareContact: true, tier: 'nano' } },
    );

    const id = await sendProposal();
    const res = await accept(id);

    expect(res.body.autoShared).toBe(true);
    expect(res.body.sharedFields.sort()).toEqual(['email', 'phone']);

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toEqual({
      phone: '+91 98301 00000',
      email: 'private@creator.test',
    });
  });

  it('never auto-shares the exact handle', async () => {
    await CreatorProfile.updateOne(
      { _id: creator.profileId },
      { $set: { autoShareContact: true, tier: 'nano' } },
    );

    const id = await sendProposal();
    await accept(id);

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).not.toHaveProperty('handle');
    expect(JSON.stringify(list.body)).not.toContain('secret.handle');
  });

  it('does not fire for a mid-tier creator carrying a stale toggle', async () => {
    // The flag survived a tier change. The accept path must re-check the tier
    // rather than trust it, or a grown creator keeps auto-sharing.
    await CreatorProfile.updateOne(
      { _id: creator.profileId },
      { $set: { autoShareContact: true, tier: 'mid' } },
    );

    const id = await sendProposal();
    const res = await accept(id);

    expect(res.body.autoShared).toBe(false);
    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toBeNull();
  });

  it('accepts cleanly when auto-share is on but nothing is filled in', async () => {
    await CreatorProfile.updateOne(
      { _id: creator.profileId },
      { $set: { autoShareContact: true, tier: 'nano' }, $unset: { phone: '', email: '' } },
    );

    const id = await sendProposal();
    const res = await accept(id);

    expect(res.status).toBe(200);
    expect(res.body.autoShared).toBe(false);
  });
});

/* --------------------------------------------------------- manual share ---- */

describe('manual contact share', () => {
  it('shares only the named fields', async () => {
    const id = await sendProposal();
    await accept(id);

    const res = await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone'] });

    expect(res.status).toBe(201);
    expect(res.body.sharedFields).toEqual(['phone']);

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toEqual({ phone: '+91 98301 00000' });
  });

  it('unions a second share into the same grant', async () => {
    const id = await sendProposal();
    await accept(id);

    await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone'] });

    await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['email'] });

    expect(await ContactReveal.countDocuments({ proposalId: id })).toBe(1);

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toEqual({
      phone: '+91 98301 00000',
      email: 'private@creator.test',
    });
  });

  it('refuses to share before accepting', async () => {
    const id = await sendProposal();

    const res = await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone'] });

    expect(res.status).toBe(403);
  });

  it('refuses an empty field list', async () => {
    const id = await sendProposal();
    await accept(id);

    const res = await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: [] });

    expect(res.status).toBe(400);
  });

  it('revoking takes the contact back', async () => {
    const id = await sendProposal();
    await accept(id);

    const share = await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone', 'email'] });

    const revoke = await request(app)
      .post(`/api/reveals/${share.body.revealId}/revoke`)
      .set('Authorization', creator.auth)
      .send({});
    expect(revoke.status).toBe(200);

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toBeNull();
  });

  it('refuses to revoke a grant belonging to another creator', async () => {
    const id = await sendProposal();
    await accept(id);
    const share = await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone'] });

    const stranger = await makeCreator({ email: `stranger2-${Date.now()}@test.dev` });
    const res = await request(app)
      .post(`/api/reveals/${share.body.revealId}/revoke`)
      .set('Authorization', stranger.auth)
      .send({});

    expect(res.status).toBe(403);
  });
});

/* ------------------------------------------------- creator-initiated path ---- */

describe('creator-initiated contact requests — PRD 6.5(b)', () => {
  const reachOut = () =>
    request(app)
      .post('/api/contact-requests')
      .set('Authorization', creator.auth)
      .send({ brandId: brand.profileId, messageText: 'I would love to work with you on this.' });

  it('unlocks chat without revealing anything', async () => {
    const res = await reachOut();

    expect(res.status).toBe(201);
    expect(res.body.chatUnlocked).toBe(true);
    expect(res.body.contactShared).toBe(false);
    expect(await ContactReveal.countDocuments({})).toBe(0);

    const chat = await request(app)
      .get(`/api/chat/contact-request/${res.body.contactRequestId}/messages`)
      .set('Authorization', brand.auth);
    expect(chat.status).toBe(200);
  });

  it('does not auto-share even for a nano creator who opted in', async () => {
    // Auto-share is scoped to the proposal-accept path. Reaching out first is a
    // conversation, not a handover.
    await CreatorProfile.updateOne(
      { _id: creator.profileId },
      { $set: { autoShareContact: true, tier: 'nano' } },
    );

    await reachOut();
    expect(await ContactReveal.countDocuments({})).toBe(0);
  });

  it('shares on the outward thread with method creator-initiated', async () => {
    const created = await reachOut();

    const res = await request(app)
      .post(`/api/contact-requests/${created.body.contactRequestId}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['email'] });

    expect(res.status).toBe(201);
    const reveal = await ContactReveal.findById(res.body.revealId);
    expect(reveal!.method).toBe('creator-initiated');
    expect(reveal!.proposalId).toBeUndefined();
  });

  it('withdrawing re-locks the chat', async () => {
    const created = await reachOut();
    const threadId = created.body.contactRequestId;

    await request(app)
      .delete(`/api/contact-requests/${threadId}`)
      .set('Authorization', creator.auth)
      .send({});

    const chat = await request(app)
      .get(`/api/chat/contact-request/${threadId}/messages`)
      .set('Authorization', brand.auth);
    expect(chat.status).toBe(403);
  });

  it('reopens the same thread rather than stacking duplicates', async () => {
    const first = await reachOut();
    await request(app)
      .delete(`/api/contact-requests/${first.body.contactRequestId}`)
      .set('Authorization', creator.auth)
      .send({});

    const second = await reachOut();
    expect(second.body.contactRequestId).toBe(first.body.contactRequestId);
  });

  it('refuses a second open request to the same brand', async () => {
    await reachOut();
    const again = await reachOut();
    expect(again.status).toBe(409);
  });

  it('shows up in the brand’s inbound list', async () => {
    await reachOut();

    const res = await request(app).get('/api/contact-requests').set('Authorization', brand.auth);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.requests[0].creator.displayName).toBe('Test Creator');
    // Even here — a creator asking to talk is not a creator handing over a number.
    expect(JSON.stringify(res.body)).not.toContain('98301');
  });
});

/* ------------------------------------------------------------------ chat ---- */

describe('chat gate — Section 6.5', () => {
  it('carries messages between the two parties', async () => {
    const id = await sendProposal();
    await accept(id);

    const sent = await request(app)
      .post(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', brand.auth)
      .send({ text: 'Great — when could you shoot?' });
    expect(sent.status).toBe(201);

    const seen = await request(app)
      .get(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', creator.auth);

    expect(seen.body.messages).toHaveLength(1);
    expect(seen.body.messages[0].text).toBe('Great — when could you shoot?');
    expect(seen.body.messages[0].mine).toBe(false);
    expect(seen.body.creatorName).toBe('Test Creator');
  });

  it('refuses a pending proposal', async () => {
    const id = await sendProposal();

    const read = await request(app)
      .get(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', brand.auth);
    expect(read.status).toBe(403);

    const write = await request(app)
      .post(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', brand.auth)
      .send({ text: 'Sneaking in early' });
    expect(write.status).toBe(403);
  });

  it('refuses a brand that is not a party to the thread', async () => {
    const id = await sendProposal();
    await accept(id);

    const res = await request(app)
      .get(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', otherBrand.auth);
    expect(res.status).toBe(403);
  });

  it('refuses an admin', async () => {
    const id = await sendProposal();
    await accept(id);

    const res = await request(app)
      .get(`/api/chat/proposal/${id}/messages`)
      .set('Authorization', admin.auth);
    expect(res.status).toBe(403);
  });

  it('refuses an anonymous caller', async () => {
    const id = await sendProposal();
    await accept(id);

    const res = await request(app).get(`/api/chat/proposal/${id}/messages`);
    expect(res.status).toBe(401);
  });
});

/* ---------------------------------------- THE confidentiality integration ---- */

describe('confidentiality integration — Section 2 & Section 10', () => {
  /**
   * "A brand who has NOT been granted a ContactReveal gets contact: null from
   * every creator-facing endpoint, no matter how the request is shaped."
   *
   * Run against a maximally favourable position for the brand: the proposal is
   * accepted, the chat is open, and the creator has contact details on file.
   */
  it('gives an ungranted brand contact: null everywhere, on an accepted thread', async () => {
    const id = await sendProposal();
    await accept(id);

    const endpoints = [
      request(app).get('/api/creators').set('Authorization', brand.auth),
      request(app).get(`/api/creators/${creator.profileId}`).set('Authorization', brand.auth),
      request(app).get('/api/proposals').set('Authorization', brand.auth),
      request(app).get(`/api/chat/proposal/${id}/messages`).set('Authorization', brand.auth),
      request(app).get('/api/contact-requests').set('Authorization', brand.auth),
    ];

    for (const call of endpoints) {
      const res = await call;
      const raw = JSON.stringify(res.body);
      expect(raw).not.toContain('98301');
      expect(raw).not.toContain('private@creator.test');
      expect(raw).not.toContain('secret.handle');
    }

    const list = await brandProposals();
    expect(list.body.proposals[0].contact).toBeNull();
  });

  it('does the same on an unlocked creator-initiated thread', async () => {
    const created = await request(app)
      .post('/api/contact-requests')
      .set('Authorization', creator.auth)
      .send({ brandId: brand.profileId, messageText: 'I would love to work with you on this.' });

    const threadId = created.body.contactRequestId;

    const endpoints = [
      request(app).get('/api/contact-requests').set('Authorization', brand.auth),
      request(app)
        .get(`/api/chat/contact-request/${threadId}/messages`)
        .set('Authorization', brand.auth),
      request(app).get(`/api/creators/${creator.profileId}`).set('Authorization', brand.auth),
    ];

    for (const call of endpoints) {
      const res = await call;
      const raw = JSON.stringify(res.body);
      expect(raw).not.toContain('98301');
      expect(raw).not.toContain('private@creator.test');
      expect(raw).not.toContain('secret.handle');
    }
  });

  it('keeps a grant on one thread from leaking into another brand’s view', async () => {
    const mine = await sendProposal();
    await accept(mine);
    await request(app)
      .post(`/api/proposals/${mine}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone', 'email'] });

    await CreditWallet.updateOne({ brandId: otherBrand.profileId }, { $set: { balance: 5 } });
    const theirs = await sendProposal(otherBrand);
    await accept(theirs);

    const theirList = await brandProposals(otherBrand);
    expect(theirList.body.proposals[0].contact).toBeNull();
    expect(JSON.stringify(theirList.body)).not.toContain('98301');

    // And the granted brand still sees it, so the check is not vacuous.
    const myList = await brandProposals();
    expect(myList.body.proposals[0].contact).not.toBeNull();
  });

  it('never lets the public profile reveal contact, even to a granted brand', async () => {
    const id = await sendProposal();
    await accept(id);
    await request(app)
      .post(`/api/proposals/${id}/share-contact`)
      .set('Authorization', creator.auth)
      .send({ sharedFields: ['phone', 'email'] });

    // Section 5: "No contact fields ever, regardless of auth state here."
    const res = await request(app)
      .get(`/api/creators/${creator.profileId}`)
      .set('Authorization', brand.auth);

    expect(res.body.creator.contact).toBeNull();
    expect(JSON.stringify(res.body)).not.toContain('98301');
  });
});
