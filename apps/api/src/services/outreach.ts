import mongoose from 'mongoose';
import type {
  BrandDirectoryQuery,
  BrandProfileUpdateInput,
  ThreadSummary,
} from '@creefi/shared-types';
import { ConflictError, NotFoundError } from '../lib/errors';
import { BrandProfile, type BrandProfileDoc } from '../models/BrandProfile';
import { ContactRequest } from '../models/ContactRequest';
import { CreatorProfile } from '../models/CreatorProfile';
import { Message } from '../models/Message';
import { Proposal } from '../models/Proposal';
import { User } from '../models/User';

/**
 * Brand settings, the creator-side brand directory and the thread list —
 * portal completion (2026-12-11). Mutual opt-in for outreach is D03: a creator
 * can only reach a brand that switched `openToCreatorOutreach` on.
 *
 * Nothing here touches a gated field. Brands are listed by company, city and
 * industry only; threads carry display names only (CLAUDE.md Section 2).
 */

const t = mongoose.trusted;
const NOT_DELETED = t({ $exists: false });

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* --------------------------------------------------------- brand profile ---- */

export interface BrandProfileView {
  id: string;
  companyName: string;
  city: string;
  industryCategory: string;
  gstNumber: string | null;
  openToCreatorOutreach: boolean;
  email: string;
}

function brandView(doc: BrandProfileDoc, email: string): BrandProfileView {
  return {
    id: doc.id,
    companyName: doc.companyName,
    city: doc.city,
    industryCategory: doc.industryCategory,
    gstNumber: doc.gstNumber ?? null,
    openToCreatorOutreach: doc.openToCreatorOutreach === true,
    email,
  };
}

export async function getBrandProfile(brandId: string, userId: string): Promise<BrandProfileView> {
  const [doc, user] = await Promise.all([
    BrandProfile.findById(brandId),
    User.findById(userId).select('email'),
  ]);
  if (!doc) throw new NotFoundError('Brand profile not found');
  return brandView(doc, user?.email ?? '');
}

export async function updateBrandProfile(
  brandId: string,
  userId: string,
  input: BrandProfileUpdateInput,
): Promise<BrandProfileView> {
  const $set: Record<string, unknown> = {};
  const $unset: Record<string, ''> = {};
  for (const key of ['companyName', 'city', 'industryCategory', 'openToCreatorOutreach'] as const) {
    if (input[key] !== undefined) $set[key] = input[key];
  }
  if (input.gstNumber !== undefined) {
    if (input.gstNumber === '') $unset.gstNumber = '';
    else $set.gstNumber = input.gstNumber;
  }
  const doc = await BrandProfile.findOneAndUpdate(
    { _id: brandId, deletedAt: NOT_DELETED },
    { ...(Object.keys($set).length ? { $set } : {}), ...(Object.keys($unset).length ? { $unset } : {}) },
    { new: true, runValidators: true },
  );
  if (!doc) throw new NotFoundError('Brand profile not found');

  // Switching outreach off closes the door going forward; requests already
  // open stay until the brand declines them (they are live conversations).
  const user = await User.findById(userId).select('email');
  return brandView(doc, user?.email ?? '');
}

/* ------------------------------------------------ creator-side directory ---- */

export async function listOutreachBrands(creatorProfileId: string, q: BrandDirectoryQuery) {
  const filter: Record<string, unknown> = { openToCreatorOutreach: true, deletedAt: NOT_DELETED };
  if (q.industry) filter.industryCategory = new RegExp(`^${escapeRegex(q.industry)}$`, 'i');
  if (q.city) filter.city = new RegExp(`^${escapeRegex(q.city)}`, 'i');
  if (q.q) filter.companyName = new RegExp(escapeRegex(q.q), 'i');

  const skip = (q.page - 1) * q.limit;
  const [docs, total] = await Promise.all([
    BrandProfile.find(filter)
      .select('companyName city industryCategory')
      .sort({ companyName: 1 })
      .skip(skip)
      .limit(q.limit),
    BrandProfile.countDocuments(filter),
  ]);

  const mine = await ContactRequest.find({
    creatorId: creatorProfileId,
    brandId: t({ $in: docs.map((d) => d._id) }),
  }).select('brandId status');
  const statusFor = new Map(mine.map((r) => [r.brandId.toString(), { id: r.id as string, status: r.status }]));

  return {
    brands: docs.map((d) => ({
      id: d.id as string,
      companyName: d.companyName,
      city: d.city,
      industryCategory: d.industryCategory,
      myRequest: statusFor.get(d.id as string) ?? null,
    })),
    page: q.page,
    limit: q.limit,
    total,
  };
}

/** A creator's own outward requests, newest first. */
export async function listCreatorContactRequests(creatorProfileId: string) {
  const docs = await ContactRequest.find({ creatorId: creatorProfileId }).sort({ updatedAt: -1 }).limit(100);
  const brands = await BrandProfile.find({ _id: t({ $in: docs.map((d) => d.brandId) }) }).select(
    'companyName city industryCategory deletedAt',
  );
  const byId = new Map(brands.map((b) => [b.id as string, b]));
  return {
    requests: docs.map((doc) => {
      const b = byId.get(doc.brandId.toString());
      return {
        id: doc.id as string,
        status: doc.status,
        messageText: doc.messageText,
        createdAt: doc.createdAt.toISOString(),
        updatedAt: doc.updatedAt.toISOString(),
        brand: b && !b.deletedAt
          ? { id: b.id as string, companyName: b.companyName, city: b.city, industryCategory: b.industryCategory }
          : { id: doc.brandId.toString(), companyName: 'Closed account', city: '', industryCategory: '' },
      };
    }),
  };
}

/** Brand closes a creator's outreach; the thread re-locks (Section 6.5). */
export async function declineContactRequest(brandId: string, requestId: string) {
  const updated = await ContactRequest.findOneAndUpdate(
    { _id: requestId, brandId, status: 'open' },
    { $set: { status: 'declined' } },
    { new: true },
  );
  if (updated) return updated;
  const existing = await ContactRequest.findById(requestId).select('brandId status');
  // Another brand's request is reported as missing, so ids can't be probed.
  if (!existing || existing.brandId.toString() !== brandId) {
    throw new NotFoundError('Contact request not found');
  }
  throw new ConflictError(`This request was already ${existing.status}`);
}

/* --------------------------------------------------------------- threads ---- */

/**
 * Every unlocked conversation for one party: accepted proposals and open
 * creator outreach (the two unlock paths, Section 6.5), newest activity first.
 */
export async function listThreads(
  party: { role: 'brand'; brandId: string } | { role: 'creator'; creatorId: string },
  userId: string,
): Promise<{ threads: ThreadSummary[] }> {
  const scope = party.role === 'brand' ? { brandId: party.brandId } : { creatorId: party.creatorId };
  const [proposals, requests] = await Promise.all([
    Proposal.find({ ...scope, status: 'accepted' }).select('brandId creatorId updatedAt').sort({ updatedAt: -1 }).limit(200),
    ContactRequest.find({ ...scope, status: 'open' }).select('brandId creatorId updatedAt').sort({ updatedAt: -1 }).limit(200),
  ]);

  const lastByThread = new Map<string, { text: string; senderId: string; createdAt: Date }>();
  const last = await Message.aggregate<{ _id: { p?: mongoose.Types.ObjectId; c?: mongoose.Types.ObjectId }; text: string; senderId: mongoose.Types.ObjectId; createdAt: Date }>([
    {
      $match: t({
        $or: [
          { proposalId: { $in: proposals.map((p) => p._id) } },
          { contactRequestId: { $in: requests.map((r) => r._id) } },
        ],
      }),
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { p: '$proposalId', c: '$contactRequestId' },
        text: { $first: '$text' },
        senderId: { $first: '$senderId' },
        createdAt: { $first: '$createdAt' },
      },
    },
  ]);
  for (const m of last) {
    const key = (m._id.p ?? m._id.c)?.toString();
    if (key) lastByThread.set(key, { text: m.text, senderId: m.senderId.toString(), createdAt: m.createdAt });
  }

  // Counterpart names: creators by display name (masked profile), brands by company.
  let names: Map<string, { name: string; tier?: string }>;
  if (party.role === 'brand') {
    const ids = [...proposals.map((p) => p.creatorId), ...requests.map((r) => r.creatorId)];
    const creators = await CreatorProfile.find({ _id: t({ $in: ids }) }).select('displayName tier deletedAt');
    names = new Map(
      creators.map((c) => [c.id as string, c.deletedAt ? { name: 'Closed account' } : { name: c.displayName, tier: c.tier }]),
    );
  } else {
    const ids = [...proposals.map((p) => p.brandId), ...requests.map((r) => r.brandId)];
    const brands = await BrandProfile.find({ _id: t({ $in: ids }) }).select('companyName deletedAt');
    names = new Map(brands.map((b) => [b.id as string, { name: b.deletedAt ? 'Closed account' : b.companyName }]));
  }

  const build = (
    threadType: ThreadSummary['threadType'],
    doc: { id: string; brandId: mongoose.Types.ObjectId; creatorId: mongoose.Types.ObjectId; updatedAt: Date },
  ): ThreadSummary => {
    const counterpartId = (party.role === 'brand' ? doc.creatorId : doc.brandId).toString();
    const who = names.get(counterpartId) ?? { name: 'Unknown' };
    const msg = lastByThread.get(doc.id);
    const updated = msg && msg.createdAt > doc.updatedAt ? msg.createdAt : doc.updatedAt;
    return {
      threadType,
      threadId: doc.id,
      counterpart: { id: counterpartId, name: who.name, ...(who.tier ? { tier: who.tier } : {}) },
      origin: threadType === 'proposal' ? 'brand-proposal' : 'creator-outreach',
      ...(msg
        ? { lastMessage: { text: msg.text.slice(0, 160), fromMe: msg.senderId === userId, createdAt: msg.createdAt.toISOString() } }
        : {}),
      updatedAt: updated.toISOString(),
    };
  };

  const threads = [
    ...proposals.map((p) => build('proposal', p as unknown as Parameters<typeof build>[1])),
    ...requests.map((r) => build('contact-request', r as unknown as Parameters<typeof build>[1])),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return { threads };
}
