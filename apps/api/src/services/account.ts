import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../lib/errors';
import { BrandProfile } from '../models/BrandProfile';
import { ConsentRecord } from '../models/ConsentRecord';
import { ContactRequest } from '../models/ContactRequest';
import { ContactReveal } from '../models/ContactReveal';
import { CreatorProfile } from '../models/CreatorProfile';
import { CreditWallet } from '../models/CreditWallet';
import { Invoice } from '../models/Invoice';
import { Message } from '../models/Message';
import { Proposal } from '../models/Proposal';
import { Review } from '../models/Review';
import { Subscription } from '../models/Subscription';
import { User } from '../models/User';
import { VerificationRequest } from '../models/VerificationRequest';
import { purgeKycDocuments, listKycDocuments } from './kycDocuments';
import { cancelOpenProposals } from './proposalLifecycle';

/**
 * Account self-service — DPDP Act 2023 (CLAUDE.md Section 11, founder note
 * "every role can export its data and delete its account").
 *
 *   change password  — current password required; bcrypt, like signup.
 *   export           — the caller's OWN data as JSON. Never the other party's
 *                      gated fields: a brand's export carries creator display
 *                      names and statuses only, exactly what its portal shows.
 *   delete           — password + typed confirmation. Closes every open request
 *                      (credits return to brands), purges a creator's gated
 *                      fields and KYC files, revokes reveals, deletes the
 *                      user's own messages, and deactivates the login.
 *                      GST invoices are kept: the law requires it, and they
 *                      hold the brand's company details, not a person's.
 */

const t = mongoose.trusted;
const BCRYPT_ROUNDS = 12;

export interface Caller {
  id: string;
  role: 'brand' | 'creator' | 'admin';
  brandProfileId?: string;
  creatorProfileId?: string;
}

async function verifyPassword(userId: string, password: string) {
  const user = await User.findById(userId).select('+passwordHash isActive');
  if (!user || !user.isActive) throw new UnauthorizedError('Account not found or deactivated');
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) throw new UnauthorizedError('That password is not correct');
  return user;
}

/* ------------------------------------------------------------- password ---- */

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await verifyPassword(userId, currentPassword);
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
}

/* --------------------------------------------------------------- export ---- */

const iso = (d?: Date | null) => (d ? d.toISOString() : null);

export async function exportAccount(caller: Caller) {
  const user = await User.findById(caller.id).select('role email phone createdAt');
  if (!user) throw new NotFoundError('Account not found');
  const consents = await ConsentRecord.find({ userId: caller.id }).sort({ recordedAt: 1 });

  const base = {
    exportedAt: new Date().toISOString(),
    format: 'creefi-account-export/1',
    account: { role: user.role, email: user.email, phone: user.phone ?? null, createdAt: iso(user.createdAt) },
    consents: consents.map((c) => ({
      purpose: c.purpose,
      granted: c.granted,
      policyVersion: c.policyVersion,
      recordedAt: iso(c.recordedAt),
    })),
    messagesSent: (await Message.find({ senderId: caller.id }).sort({ createdAt: 1 }).limit(5000)).map((m) => ({
      thread: m.proposalId ? { type: 'proposal', id: m.proposalId.toString() } : { type: 'contact-request', id: m.contactRequestId?.toString() },
      text: m.text,
      createdAt: iso(m.createdAt),
    })),
    reviewsWritten: (await Review.find({ raterId: caller.id })).map((r) => ({
      dealId: r.dealId.toString(),
      rating: r.rating,
      text: r.text,
      createdAt: iso(r.createdAt),
    })),
  };

  if (caller.role === 'creator' && caller.creatorProfileId) {
    // The creator's own gated fields belong to them: their export includes them.
    const profile = await CreatorProfile.findById(caller.creatorProfileId).select(
      '+phone +email +payoutDetails +socialAccounts.handle',
    );
    const [proposals, requests, reveals, verifications, documents] = await Promise.all([
      Proposal.find({ creatorId: caller.creatorProfileId }).sort({ createdAt: -1 }),
      ContactRequest.find({ creatorId: caller.creatorProfileId }),
      ContactReveal.find({ creatorId: caller.creatorProfileId }),
      VerificationRequest.find({ creatorId: caller.creatorProfileId }),
      listKycDocuments(caller.creatorProfileId),
    ]);
    return {
      ...base,
      profile: profile?.toObject({ versionKey: false }) ?? null,
      proposalsReceived: proposals.map((p) => ({
        id: p.id as string,
        brandId: p.brandId.toString(),
        briefText: p.briefText,
        status: p.status,
        counteroffer: p.counteroffer ?? null,
        createdAt: iso(p.createdAt),
        respondedAt: iso(p.respondedAt),
      })),
      outreach: requests.map((r) => ({
        id: r.id as string,
        brandId: r.brandId.toString(),
        messageText: r.messageText,
        status: r.status,
        createdAt: iso(r.createdAt),
      })),
      contactShares: reveals.map((r) => ({
        brandId: r.brandId.toString(),
        sharedFields: r.sharedFields,
        method: r.method,
        status: r.status,
        sharedAt: iso(r.sharedAt),
      })),
      verification: verifications.map((v) => ({ status: v.status, createdAt: iso(v.createdAt) })),
      verificationDocuments: documents.map((d) => ({ name: d.name, bytes: d.bytes, uploadedAt: d.uploadedAt })),
    };
  }

  if (caller.role === 'brand' && caller.brandProfileId) {
    const brandId = caller.brandProfileId;
    const [profile, wallet, proposals, requests, invoices, subs] = await Promise.all([
      BrandProfile.findById(brandId),
      CreditWallet.findOne({ brandId }),
      Proposal.find({ brandId }).sort({ createdAt: -1 }),
      ContactRequest.find({ brandId }),
      Invoice.find({ brandId }).sort({ issuedAt: -1 }),
      Subscription.find({ brandId }),
    ]);
    // Creators appear by display name only — what the brand portal shows.
    const names = new Map(
      (await CreatorProfile.find({ _id: t({ $in: proposals.map((p) => p.creatorId).concat(requests.map((r) => r.creatorId)) }) }).select('displayName')).map(
        (c) => [c.id as string, c.displayName],
      ),
    );
    return {
      ...base,
      profile: profile?.toObject({ versionKey: false }) ?? null,
      wallet: wallet
        ? {
            balance: wallet.balance,
            reserved: wallet.reserved,
            transactions: wallet.transactions.map((x) => ({ type: x.type, amount: x.amount, createdAt: iso(x.createdAt) })),
          }
        : null,
      proposalsSent: proposals.map((p) => ({
        id: p.id as string,
        creator: names.get(p.creatorId.toString()) ?? 'Unknown',
        briefText: p.briefText,
        status: p.status,
        chargePath: p.chargePath,
        createdAt: iso(p.createdAt),
      })),
      creatorOutreachReceived: requests.map((r) => ({
        creator: names.get(r.creatorId.toString()) ?? 'Unknown',
        messageText: r.messageText,
        status: r.status,
        createdAt: iso(r.createdAt),
      })),
      invoices: invoices.map((i) => ({
        invoiceNumber: i.invoiceNumber,
        totalPaise: i.totalPaise,
        gstPaise: i.gstPaise,
        issuedAt: iso(i.issuedAt),
      })),
      subscriptions: subs.map((s) => ({ plan: s.plan, status: s.status, renewsAt: iso(s.renewsAt) })),
    };
  }

  return base;
}

/* --------------------------------------------------------------- delete ---- */

export interface DeletionSummary {
  requestsClosed: number;
  outreachClosed: number;
  revealsRevoked: number;
  messagesDeleted: number;
  documentsDeleted: number;
}

export async function deleteAccount(caller: Caller, password: string): Promise<DeletionSummary> {
  // Admins are the platform owner's staff; their accounts are managed by the
  // owner, not self-deleted mid-session from the console.
  if (caller.role === 'admin') throw new ForbiddenError('Admin accounts are removed by the platform owner');
  await verifyPassword(caller.id, password);

  const now = new Date();
  const summary: DeletionSummary = {
    requestsClosed: 0,
    outreachClosed: 0,
    revealsRevoked: 0,
    messagesDeleted: 0,
    documentsDeleted: 0,
  };

  if (caller.role === 'creator' && caller.creatorProfileId) {
    const creatorId = caller.creatorProfileId;
    summary.requestsClosed = (await cancelOpenProposals({ creatorId })).cancelled;
    summary.outreachClosed = (
      await ContactRequest.updateMany({ creatorId, status: 'open' }, { $set: { status: 'withdrawn' } })
    ).modifiedCount;
    summary.revealsRevoked = (
      await ContactReveal.updateMany({ creatorId, status: 'granted' }, { $set: { status: 'revoked', revokedAt: now } })
    ).modifiedCount;
    summary.documentsDeleted = await purgeKycDocuments(creatorId);
    await VerificationRequest.updateMany({ creatorId }, { $set: { kycDocs: [] } });
    await VerificationRequest.updateMany({ creatorId, status: 'pending' }, { $set: { status: 'rejected' } });

    // Gated fields PURGED, not flagged (Section 11). The profile row stays as
    // an anonymous tombstone so past proposals still resolve to something.
    await CreatorProfile.updateOne(
      { _id: creatorId },
      {
        $set: {
          displayName: 'Deleted creator',
          bio: '',
          portfolioUrls: [],
          socialAccounts: [],
          autoShareContact: false,
          barterOpen: false,
          deletedAt: now,
        },
        $unset: { phone: '', email: '', payoutDetails: '', city: '' },
      },
    );
  }

  if (caller.role === 'brand' && caller.brandProfileId) {
    const brandId = caller.brandProfileId;
    summary.requestsClosed = (await cancelOpenProposals({ brandId })).cancelled;
    summary.outreachClosed = (
      await ContactRequest.updateMany({ brandId, status: 'open' }, { $set: { status: 'declined' } })
    ).modifiedCount;
    // Whatever creators shared with this brand stops resolving at once.
    summary.revealsRevoked = (
      await ContactReveal.updateMany({ brandId, status: 'granted' }, { $set: { status: 'revoked', revokedAt: now } })
    ).modifiedCount;
    await Subscription.updateMany({ brandId, status: 'active' }, { $set: { status: 'canceled' } });
    await BrandProfile.updateOne({ _id: brandId }, { $set: { openToCreatorOutreach: false, deletedAt: now } });
  }

  summary.messagesDeleted = (await Message.deleteMany({ senderId: caller.id })).deletedCount;

  await ConsentRecord.create({
    userId: caller.id,
    purpose: 'matchmaking',
    granted: false,
    policyVersion: 'account-deleted',
    recordedAt: now,
  });

  // The login dies: requireAuth refuses inactive users, the e-mail is freed
  // and unguessable, and the password hash matches nothing.
  await User.updateOne(
    { _id: caller.id },
    {
      $set: {
        isActive: false,
        email: `deleted+${caller.id}@deleted.creefi.invalid`,
        passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 4),
      },
      $unset: { phone: '' },
    },
  );

  return summary;
}
