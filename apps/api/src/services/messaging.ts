import type { ThreadType } from '@creefi/shared-types';
import { NotFoundError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { CreatorProfile } from '../models/CreatorProfile';
import { Message } from '../models/Message';
import { assertCanChat, type ThreadParties } from './threadGate';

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
