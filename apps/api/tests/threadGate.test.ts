import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * Thread unlock — CLAUDE.md Section 6.5 & Section 10.
 * A pending or declined proposal is not a conversation.
 */

let brand: TestActor;
let creator: TestActor;
let stranger: TestActor;

let Proposal: typeof import('../src/models/Proposal').Proposal;
let ContactRequest: typeof import('../src/models/ContactRequest').ContactRequest;
let gate: typeof import('../src/services/threadGate');

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ Proposal } = await import('../src/models/Proposal'));
  ({ ContactRequest } = await import('../src/models/ContactRequest'));
  gate = await import('../src/services/threadGate');
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  creator = await makeCreator();
  stranger = await makeBrand(`stranger-${Date.now()}@test.dev`);
});

const proposalWith = (status: 'sent' | 'accepted' | 'declined') =>
  Proposal.create({
    brandId: brand.profileId,
    creatorId: creator.profileId,
    briefText: 'A brief long enough to satisfy validation.',
    status,
  });

describe('assertThreadUnlocked — proposal threads', () => {
  it('opens an accepted proposal', async () => {
    const p = await proposalWith('accepted');
    const parties = await gate.assertThreadUnlocked('proposal', p.id);
    expect(parties).toEqual({ brandId: brand.profileId, creatorId: creator.profileId });
  });

  it('keeps a pending proposal closed', async () => {
    const p = await proposalWith('sent');
    await expect(gate.assertThreadUnlocked('proposal', p.id)).rejects.toThrow(
      /conversation is not open/,
    );
  });

  it('keeps a declined proposal closed', async () => {
    const p = await proposalWith('declined');
    await expect(gate.assertThreadUnlocked('proposal', p.id)).rejects.toThrow();
  });

  it('rejects a proposal that does not exist', async () => {
    await expect(
      gate.assertThreadUnlocked('proposal', '507f1f77bcf86cd799439011'),
    ).rejects.toThrow();
  });
});

describe('assertThreadUnlocked — creator-initiated threads', () => {
  it('opens on an open contact request', async () => {
    const cr = await ContactRequest.create({
      creatorId: creator.profileId,
      brandId: brand.profileId,
      messageText: 'I would love to work with you.',
    });
    const parties = await gate.assertThreadUnlocked('contact-request', cr.id);
    expect(parties.brandId).toBe(brand.profileId);
  });

  it('closes again once withdrawn', async () => {
    const cr = await ContactRequest.create({
      creatorId: creator.profileId,
      brandId: brand.profileId,
      messageText: 'I would love to work with you.',
      status: 'withdrawn',
    });
    await expect(gate.assertThreadUnlocked('contact-request', cr.id)).rejects.toThrow();
  });

  it('stays closed when the brand declined it', async () => {
    const cr = await ContactRequest.create({
      creatorId: creator.profileId,
      brandId: brand.profileId,
      messageText: 'I would love to work with you.',
      status: 'declined',
    });
    await expect(gate.assertThreadUnlocked('contact-request', cr.id)).rejects.toThrow();
  });
});

describe('assertThreadParty', () => {
  const parties = () => ({ brandId: brand.profileId, creatorId: creator.profileId });

  it('admits the brand on the thread', () => {
    expect(() =>
      gate.assertThreadParty(parties(), { role: 'brand', brandProfileId: brand.profileId }),
    ).not.toThrow();
  });

  it('admits the creator on the thread', () => {
    expect(() =>
      gate.assertThreadParty(parties(), { role: 'creator', creatorProfileId: creator.profileId }),
    ).not.toThrow();
  });

  it('turns away a different brand', () => {
    expect(() =>
      gate.assertThreadParty(parties(), { role: 'brand', brandProfileId: stranger.profileId }),
    ).toThrow(/not a participant/);
  });

  it('turns away an admin', () => {
    expect(() => gate.assertThreadParty(parties(), { role: 'admin' })).toThrow(/not a participant/);
  });

  it('turns away a brand-role caller with a creator profile id', () => {
    expect(() =>
      gate.assertThreadParty(parties(), { role: 'brand', creatorProfileId: creator.profileId }),
    ).toThrow();
  });
});
