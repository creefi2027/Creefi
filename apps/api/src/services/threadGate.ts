import type { ThreadType } from '@creefi/shared-types';
import { ForbiddenError, ThreadLockedError } from '../lib/errors';
import { ContactRequest } from '../models/ContactRequest';
import { Proposal } from '../models/Proposal';

export interface ThreadParties {
  brandId: string;
  creatorId: string;
}

/**
 * Thread unlock — CLAUDE.md Section 6.5.
 *
 * One function, used by every chat route on both sides. Never re-implement this
 * check inline in a handler: two copies drift, and the drifting one is the leak.
 *
 * A thread unlocks exactly two ways and no others:
 *   (a) the proposal was accepted — the brand asked, the creator said yes;
 *   (b) an open ContactRequest exists — the creator reached out first.
 *
 * Unlocked is not revealed. An unlocked thread still exposes zero contact
 * fields; that remains gated behind ContactReveal (Section 2).
 */
export async function assertThreadUnlocked(
  threadType: ThreadType,
  threadId: string,
): Promise<ThreadParties> {
  if (threadType === 'proposal') {
    const proposal = await Proposal.findById(threadId).select('brandId creatorId status');
    if (!proposal || proposal.status !== 'accepted') throw new ThreadLockedError();
    return { brandId: proposal.brandId.toString(), creatorId: proposal.creatorId.toString() };
  }

  const request = await ContactRequest.findById(threadId).select('brandId creatorId status');
  if (!request || request.status !== 'open') throw new ThreadLockedError();
  return { brandId: request.brandId.toString(), creatorId: request.creatorId.toString() };
}

/** Confirms the caller is one of the two parties on the thread, not a bystander. */
export function assertThreadParty(
  parties: ThreadParties,
  user: { role: string; brandProfileId?: string; creatorProfileId?: string },
): void {
  const isBrandParty = user.role === 'brand' && user.brandProfileId === parties.brandId;
  const isCreatorParty = user.role === 'creator' && user.creatorProfileId === parties.creatorId;

  if (!isBrandParty && !isCreatorParty) {
    throw new ForbiddenError('You are not a participant in this conversation');
  }
}

/** Convenience wrapper: unlock check plus party check, in the order routes need. */
export async function assertCanChat(
  threadType: ThreadType,
  threadId: string,
  user: { role: string; brandProfileId?: string; creatorProfileId?: string },
): Promise<ThreadParties> {
  const parties = await assertThreadUnlocked(threadType, threadId);
  assertThreadParty(parties, user);
  return parties;
}
