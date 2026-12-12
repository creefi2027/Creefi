import type { PublicCreator, ShareableContactField, ThreadType } from '@creefi/shared-types';
import { NotFoundError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { ContactReveal } from '../models/ContactReveal';
import { CreatorProfile } from '../models/CreatorProfile';
import { Message } from '../models/Message';
import { assertCanChat, type ThreadParties } from './threadGate';
import { resolveContactFor } from './contactVisibility';

export interface ChatUser {
  id: string;
  role: string;
  brandProfileId?: string;
  creatorProfileId?: string;
}

export interface MessageView {
  id: string;
  text: string;
  createdAt: string;
  mine: boolean;
  senderRole: 'brand' | 'creator';
}

const threadFilter = (threadType: ThreadType, threadId: string) =>
  threadType === 'proposal' ? { proposalId: threadId } : { contactRequestId: threadId };

/**
 * Read a thread. The gate runs first, every time — CLAUDE.md Section 6.5.
 *
 * Messages carry no contact fields of their own, but an unlocked thread is still
 * not a reveal: what a creator types into chat is their choice, and the platform
 * does not surface their phone number alongside it.
 */
export async function listMessages(
  threadType: ThreadType,
  threadId: string,
  user: ChatUser,
): Promise<{ messages: MessageView[]; parties: ThreadParties }> {
  const parties = await assertCanChat(threadType, threadId, user);

  const docs = await Message.find(threadFilter(threadType, threadId)).sort({ createdAt: 1 });

  const messages = docs.map((doc) => ({
    id: doc.id,
    text: doc.text,
    createdAt: doc.createdAt.toISOString(),
    mine: doc.senderId.toString() === user.id,
    senderRole: (doc.senderId.toString() === user.id
      ? user.role
      : user.role === 'brand'
        ? 'creator'
        : 'brand') as 'brand' | 'creator',
  }));

  return { messages, parties };
}

export async function postMessage(
  threadType: ThreadType,
  threadId: string,
  user: ChatUser,
  text: string,
): Promise<MessageView> {
  // Same gate on write. A thread that cannot be read cannot be written to, and
  // a declined proposal never becomes a conversation.
  await assertCanChat(threadType, threadId, user);

  const [doc] = await Message.create([
    { ...threadFilter(threadType, threadId), senderId: user.id, text },
  ]);
  if (!doc) throw new Error('postMessage: create returned no document');

  return {
    id: doc.id,
    text: doc.text,
    createdAt: doc.createdAt.toISOString(),
    mine: true,
    senderRole: user.role as 'brand' | 'creator',
  };
}

/** Display names for a thread header. Masked on both sides — no contact fields. */
export async function threadHeader(parties: ThreadParties): Promise<{
  brandName: string;
  creatorName: string;
}> {
  const [brand, creator] = await Promise.all([
    BrandProfile.findById(parties.brandId).select('companyName'),
    CreatorProfile.findById(parties.creatorId).select('displayName'),
  ]);

  if (!brand || !creator) throw new NotFoundError('Conversation participants not found');
  return { brandName: brand.companyName, creatorName: creator.displayName };
}

/**
 * What each party may know about contact on this thread.
 *
 * Creator: this thread's grant (if live) and which details they have on file,
 * so the share panel can offer only what exists. Their own values are not
 * echoed here — the profile page is where a creator reads those.
 *
 * Brand: the contact released to them, resolved by the one sanctioned path
 * (resolveContactFor, Section 2 / ADR-0004). Null unless a granted reveal
 * exists for this exact pair.
 */
export type ThreadContactState =
  | {
      side: 'creator';
      share: { revealId: string; sharedFields: ShareableContactField[] } | null;
      onFile: ShareableContactField[];
    }
  | { side: 'brand'; contact: PublicCreator['contact'] };

export async function threadContactState(
  threadType: ThreadType,
  threadId: string,
  parties: ThreadParties,
  user: ChatUser,
): Promise<ThreadContactState> {
  if (user.role === 'brand') {
    return { side: 'brand', contact: await resolveContactFor(parties.creatorId, user) };
  }

  const [reveal, profile] = await Promise.all([
    ContactReveal.findOne({ ...threadFilter(threadType, threadId), status: 'granted' }).select(
      'sharedFields',
    ),
    CreatorProfile.findById(parties.creatorId).select('+phone +email +socialAccounts.handle'),
  ]);

  const onFile: ShareableContactField[] = [];
  if (profile?.phone) onFile.push('phone');
  if (profile?.email) onFile.push('email');
  if (profile?.socialAccounts?.[0]?.handle) onFile.push('handle');

  return {
    side: 'creator',
    share:
      reveal && reveal.sharedFields.length > 0
        ? { revealId: reveal.id, sharedFields: reveal.sharedFields as ShareableContactField[] }
        : null,
    onFile,
  };
}
