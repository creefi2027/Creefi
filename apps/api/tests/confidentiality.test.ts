import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import { clearDb, startTestDb, stopTestDb, stubEnv } from './setup';
import { makeBrand, makeCreator, type TestActor } from './helpers';

/**
 * THE CONFIDENTIALITY RULE — CLAUDE.md Section 2 & Section 10.
 *
 * "A brand who has NOT been granted a ContactReveal gets contact: null from
 * every creator-facing endpoint, no matter how the request is shaped."
 *
 * These assertions sit at the layer that actually makes the guarantee: the
 * default query projection and the single resolver every route must go through.
 * A route added in a later sprint inherits the guarantee only by using them.
 */

let brand: TestActor;
let otherBrand: TestActor;
let creator: TestActor;

let CreatorProfile: typeof import('../src/models/CreatorProfile').CreatorProfile;
let ContactReveal: typeof import('../src/models/ContactReveal').ContactReveal;
let Proposal: typeof import('../src/models/Proposal').Proposal;
let contactVisibility: typeof import('../src/services/contactVisibility');

beforeAll(async () => {
  stubEnv();
  await startTestDb();
  ({ CreatorProfile } = await import('../src/models/CreatorProfile'));
  ({ ContactReveal } = await import('../src/models/ContactReveal'));
  ({ Proposal } = await import('../src/models/Proposal'));
  contactVisibility = await import('../src/services/contactVisibility');
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearDb();
  brand = await makeBrand();
  otherBrand = await makeBrand(`other-${Date.now()}@test.dev`);
  creator = await makeCreator();
});

const grant = async (
  creatorId: string,
  brandId: string,
  sharedFields: string[],
  status: 'granted' | 'revoked' = 'granted',
) => {
  const proposal = await Proposal.create({
    brandId,
    creatorId,
    briefText: 'A brief long enough to satisfy validation.',
    status: 'accepted',
  });
  return ContactReveal.create({
    proposalId: proposal._id,
    creatorId,
    brandId,
    method: 'manual',
    sharedFields,
    status,
  });
};

describe('gated fields are excluded at the query level', () => {
  it('omits phone, email and payout details from a bare findById', async () => {
    const doc = await CreatorProfile.findById(creator.profileId);
    expect(doc).not.toBeNull();
    expect(doc!.phone).toBeUndefined();
    expect(doc!.email).toBeUndefined();
    expect(doc!.payoutDetails).toBeUndefined();
  });

  it('omits the exact social handle while keeping the platform name', async () => {
    const doc = await CreatorProfile.findById(creator.profileId);
    // The stored value is the enum slug; the display label is applied by
    // toPublicCreator at serialisation time.
    expect(doc!.socialAccounts[0]?.platform).toBe('instagram');
    expect(doc!.socialAccounts[0]?.handle).toBeUndefined();
  });

  it('omits them from the public projection helper', async () => {
    const doc = await contactVisibility.findPublicCreator(creator.profileId);
    const raw = JSON.stringify(doc);
    expect(raw).not.toContain('98301');
    expect(raw).not.toContain('private@creator.test');
    expect(raw).not.toContain('secret.handle');
  });

  it('omits them from a list query', async () => {
    const docs = await contactVisibility.findPublicCreators({});
    expect(JSON.stringify(docs)).not.toContain('private@creator.test');
  });
});

describe('resolveContactFor', () => {
  it('returns null for an anonymous caller', async () => {
    expect(await contactVisibility.resolveContactFor(creator.profileId, undefined)).toBeNull();
  });

  it('returns null for a brand with no reveal', async () => {
    const contact = await contactVisibility.resolveContactFor(creator.profileId, {
      role: 'brand',
      brandProfileId: brand.profileId,
    });
    expect(contact).toBeNull();
  });

  it('returns null for a creator-role caller even with a reveal on file', async () => {
    await grant(creator.profileId, brand.profileId, ['phone']);
    expect(
      await contactVisibility.resolveContactFor(creator.profileId, { role: 'creator' }),
    ).toBeNull();
  });

  it('returns null for an admin — ops staff read contact through audited paths only', async () => {
    await grant(creator.profileId, brand.profileId, ['phone']);
    expect(
      await contactVisibility.resolveContactFor(creator.profileId, { role: 'admin' }),
    ).toBeNull();
  });

  it('returns null when the reveal belongs to a different brand', async () => {
    await grant(creator.profileId, otherBrand.profileId, ['phone', 'email']);
    const contact = await contactVisibility.resolveContactFor(creator.profileId, {
      role: 'brand',
      brandProfileId: brand.profileId,
    });
    expect(contact).toBeNull();
  });

  it('returns null once the reveal is revoked', async () => {
    await grant(creator.profileId, brand.profileId, ['phone'], 'revoked');
    const contact = await contactVisibility.resolveContactFor(creator.profileId, {
      role: 'brand',
      brandProfileId: brand.profileId,
    });
    expect(contact).toBeNull();
  });

  it('returns null for a brand-role caller carrying no brand profile id', async () => {
    await grant(creator.profileId, brand.profileId, ['phone']);
    expect(await contactVisibility.resolveContactFor(creator.profileId, { role: 'brand' })).toBeNull();
  });

  it('honours a partial grant — phone shared must not leak email', async () => {
    await grant(creator.profileId, brand.profileId, ['phone']);
    const contact = await contactVisibility.resolveContactFor(creator.profileId, {
      role: 'brand',
      brandProfileId: brand.profileId,
    });
    expect(contact).toEqual({ phone: '+91 98301 00000' });
    expect(contact).not.toHaveProperty('email');
    expect(contact).not.toHaveProperty('handle');
  });

  it('returns every field the creator did grant', async () => {
    await grant(creator.profileId, brand.profileId, ['phone', 'email', 'handle']);
    const contact = await contactVisibility.resolveContactFor(creator.profileId, {
      role: 'brand',
      brandProfileId: brand.profileId,
    });
    expect(contact).toEqual({
      phone: '+91 98301 00000',
      email: 'private@creator.test',
      handle: '@secret.handle',
    });
  });
});

describe('toPublicCreator', () => {
  it('defaults contact to null when a route forgets to resolve it', async () => {
    const doc = await contactVisibility.findPublicCreator(creator.profileId);
    const payload = contactVisibility.toPublicCreator(doc!);
    expect(payload.contact).toBeNull();
  });

  it('never puts a handle in the platform list', async () => {
    const doc = await contactVisibility.findPublicCreator(creator.profileId);
    const payload = contactVisibility.toPublicCreator(doc!);
    expect(payload.platforms).toEqual(['Instagram']);
    expect(JSON.stringify(payload)).not.toContain('secret.handle');
  });
});

describe('ContactReveal integrity', () => {
  it('refuses a reveal that belongs to no thread', async () => {
    await expect(
      ContactReveal.create({
        creatorId: creator.profileId,
        brandId: brand.profileId,
        method: 'manual',
        sharedFields: ['phone'],
      }),
    ).rejects.toThrow(/exactly one of proposalId or contactRequestId/);
  });

  it('refuses an empty sharedFields list — a reveal must reveal something', async () => {
    const proposal = await Proposal.create({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: 'A brief long enough to satisfy validation.',
      status: 'accepted',
    });
    await expect(
      ContactReveal.create({
        proposalId: proposal._id,
        creatorId: creator.profileId,
        brandId: brand.profileId,
        method: 'manual',
        sharedFields: [],
      }),
    ).rejects.toThrow();
  });

  it('allows only one reveal per proposal', async () => {
    const proposal = await Proposal.create({
      brandId: brand.profileId,
      creatorId: creator.profileId,
      briefText: 'A brief long enough to satisfy validation.',
      status: 'accepted',
    });
    const base = {
      proposalId: proposal._id,
      creatorId: creator.profileId,
      brandId: brand.profileId,
      method: 'manual' as const,
      sharedFields: ['phone'],
    };
    await ContactReveal.create(base);
    await expect(ContactReveal.create(base)).rejects.toThrow();
  });
});
