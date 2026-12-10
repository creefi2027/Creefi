import type { ShareableContactField } from '@creefi/shared-types';
import { AUTO_SHARE_ELIGIBLE_TIERS } from '@creefi/shared-types';
import type { ClientSession } from 'mongoose';
import { ConflictError, ForbiddenError, NotFoundError } from '../lib/errors';
import { ContactRequest } from '../models/ContactRequest';
import { ContactReveal, type ContactRevealDoc } from '../models/ContactReveal';
import { CreatorProfile } from '../models/CreatorProfile';
import { features } from '../config/features';

/**
 * The only module permitted to create a granted ContactReveal — CLAUDE.md
 * Section 2 and Section 5.
 *
 * Three callers, all creator-authenticated:
 *   1. POST /api/proposals/:id/share-contact       (method 'manual')
 *   2. POST /api/contact-requests/:id/share-contact (method 'creator-initiated')
 *   3. the auto-share branch inside /proposals/:id/accept (method 'auto')
 *
 * No brand-role or admin-role path may reach these functions. If a fourth
 * caller ever appears, it belongs here rather than inlined somewhere else.
 */

/**
 * Fields auto-share releases.
 *
 * Deliberately phone and email only — never the exact handle. Auto-share is a
 * convenience for creators who want deal velocity, not a blanket waiver, and
 * the handle is the field that makes a creator reachable everywhere at once.
 * A creator who wants to hand that over does it deliberately, per proposal.
 */
const AUTO_SHARE_FIELDS: ShareableContactField[] = ['phone', 'email'];

/** Drops fields the creator has not actually filled in. */
async function presentFields(
  creatorProfileId: string,
  requested: readonly ShareableContactField[],
  session?: ClientSession,
): Promise<ShareableContactField[]> {
  const query = CreatorProfile.findById(creatorProfileId).select('+phone +email +socialAccounts.handle');
  if (session) query.session(session);
  const profile = await query;
  if (!profile) throw new NotFoundError('Creator profile not found');

  return requested.filter((field) => {
    if (field === 'phone') return Boolean(profile.phone);
    if (field === 'email') return Boolean(profile.email);
    return Boolean(profile.socialAccounts?.[0]?.handle);
  });
}

export interface GrantParams {
  creatorProfileId: string;
  brandId: string;
  sharedFields: readonly ShareableContactField[];
  method: 'auto' | 'manual' | 'creator-initiated';
  proposalId?: string;
  contactRequestId?: string;
  session?: ClientSession;
}

/**
 * Creates or updates the grant for one thread.
 *
 * A creator who shares a phone today and an email tomorrow should end up with
 * one grant covering both, not two competing documents — the unique index per
 * thread enforces that, so this upserts and unions the field list.
 */
export async function grantContactReveal(params: GrantParams): Promise<ContactRevealDoc> {
  const { creatorProfileId, brandId, method, proposalId, contactRequestId, session } = params;

  if (Boolean(proposalId) === Boolean(contactRequestId)) {
    throw new Error('grantContactReveal: pass exactly one of proposalId or contactRequestId');
  }

  const fields = await presentFields(creatorProfileId, params.sharedFields, session);
  if (fields.length === 0) {
    throw new ConflictError(
      'None of those details are filled in on your profile yet, so there is nothing to share.',
    );
  }

  const threadFilter = proposalId ? { proposalId } : { contactRequestId };
  const query = ContactReveal.findOne(threadFilter);
  if (session) query.session(session);
  const existing = await query;

  if (existing) {
    // Union only with a LIVE grant. A revoked grant's old fields must not come
    // back because the creator re-shared a subset — that would release a field
    // they took back without choosing it again (security review, 2026-12-10).
    const base = existing.status === 'granted' ? existing.sharedFields : [];
    const union = [...new Set([...base, ...fields])];
    existing.sharedFields = union as ShareableContactField[];
    existing.status = 'granted';
    existing.sharedAt = new Date();
    existing.revokedAt = undefined;
    await existing.save({ session });
    return existing;
  }

  const [created] = await ContactReveal.create(
    [
      {
        ...threadFilter,
        creatorId: creatorProfileId,
        brandId,
        method,
        sharedFields: fields,
        status: 'granted',
        sharedAt: new Date(),
      },
    ],
    { session },
  );
  if (!created) throw new Error('grantContactReveal: create returned no document');
  return created;
}

/**
 * Auto-share on accept — CLAUDE.md Section 6.4.
 *
 * Fires only when the creator opted in AND their tier still allows it. The tier
 * check is repeated here rather than trusted from the stored flag: a creator who
 * grew past micro between setting the toggle and accepting must not auto-share,
 * and defending that in one place only is how it eventually slips.
 *
 * Returns null when nothing was shared, which is the ordinary case.
 */
export async function maybeAutoShareOnAccept(params: {
  creatorProfileId: string;
  brandId: string;
  proposalId: string;
  session?: ClientSession;
}): Promise<ContactRevealDoc | null> {
  const query = CreatorProfile.findById(params.creatorProfileId).select('autoShareContact tier');
  // D07 kill switch, checked here as well as in the accept path.
  if (!features().autoShare) return null;

  if (params.session) query.session(params.session);
  const profile = await query;
  if (!profile) throw new NotFoundError('Creator profile not found');

  if (!profile.autoShareContact) return null;
  if (!AUTO_SHARE_ELIGIBLE_TIERS.includes(profile.tier)) return null;

  try {
    return await grantContactReveal({
      creatorProfileId: params.creatorProfileId,
      brandId: params.brandId,
      sharedFields: AUTO_SHARE_FIELDS,
      method: 'auto',
      proposalId: params.proposalId,
      ...(params.session ? { session: params.session } : {}),
    });
  } catch (err) {
    // A creator with auto-share on but no phone or email on file has nothing to
    // release. That must not fail the acceptance itself — the proposal is
    // accepted either way, and the creator can share manually later.
    if (err instanceof ConflictError) return null;
    throw err;
  }
}

/**
 * Withdraws a grant. The document stays, flipped to 'revoked', so the history of
 * what was shared and when survives — an erased row would erase the audit trail
 * along with the access.
 */
export async function revokeContactReveal(
  creatorProfileId: string,
  revealId: string,
): Promise<ContactRevealDoc> {
  const reveal = await ContactReveal.findById(revealId);
  if (!reveal) throw new NotFoundError('No contact share found');

  if (reveal.creatorId.toString() !== creatorProfileId) {
    throw new ForbiddenError('You can only revoke a share you granted');
  }

  reveal.status = 'revoked';
  reveal.revokedAt = new Date();
  await reveal.save();
  return reveal;
}

/** Grants a creator has issued, for their own "who can reach me" view. */
export async function listGrantsByCreator(creatorProfileId: string) {
  return ContactReveal.find({ creatorId: creatorProfileId }).sort({ sharedAt: -1 });
}

export { AUTO_SHARE_FIELDS };

/** Re-exported so route handlers touch the request models through one import. */
export { ContactRequest };
