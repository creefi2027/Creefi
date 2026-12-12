import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  AUTO_SHARE_ELIGIBLE_TIERS,
  counterofferSchema,
  createContactRequestSchema,
  creatorContactUpdateSchema,
  creatorProfileUpdateSchema,
  inboxListSchema,
  objectIdSchema,
  proposalIdParamSchema,
  shareContactSchema,
  socialConnectSchema,
  socialPlatformSchema,
  type CounterofferInput,
  type CreatorContactUpdateInput,
  type InboxListInput,
  type OwnCreatorProfile,
  type ShareableContactField,
  type SocialConnectInput,
  type SocialPlatform,
} from '@creefi/shared-types';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { requireCreatorProfile, requireRole } from '../middleware/rbac';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import {
  BadGatewayError,
  FeatureDisabledError,
  ForbiddenError,
  NotFoundError,
} from '../lib/errors';
import { CreatorProfile } from '../models/CreatorProfile';
import { Proposal } from '../models/Proposal';
import { connectSocialAccount, disconnectSocialAccount } from '../services/socialAccounts';
import { SocialProviderError } from '../services/socialProviders';
import {
  createContactRequest,
  listCreatorInbox,
  withdrawContactRequest,
} from '../services/creatorInbox';
import {
  grantContactReveal,
  listGrantsByCreator,
  revokeContactReveal,
} from '../services/contactReveal';
import {
  acceptProposal,
  counterProposal,
  declineProposal,
} from '../services/proposalLifecycle';
import { features } from '../config/features';
import { counterofferView } from '../services/proposalQueries';
import { applyForVerification } from '../services/trust';
import { assertOwnKeys } from '../services/kycDocuments';
import { ContactRequest } from '../models/ContactRequest';

/** Guards are per route — see the note in brand.routes.ts for why not router.use(). */
export const creatorRouter = Router();

const creatorOnly = [requireAuth, requireRole('creator'), requireCreatorProfile] as const;

const idParam = z.object({ id: objectIdSchema });

/**
 * The creator's own profile, including their contact values.
 *
 * This is the single endpoint that returns gated fields without a ContactReveal,
 * and it is sound: the caller is the data subject, and the query is scoped to
 * req.user.creatorProfileId, which comes from the verified token rather than
 * from anything the client sent.
 */
creatorRouter.get(
  '/profile',
  ...creatorOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await CreatorProfile.findById(req.user!.creatorProfileId).select(
        '+phone +email +socialAccounts.handle',
      );
      if (!profile) throw new NotFoundError('Creator profile not found');

      const payload: OwnCreatorProfile = {
        id: profile.id,
        displayName: profile.displayName,
        bio: profile.bio,
        categories: profile.categories,
        tier: profile.tier,
        followerCount: profile.followerCount,
        engagementRate: profile.engagementRate,
        barterOpen: profile.barterOpen,
        autoShareContact: profile.autoShareContact,
        // D07: auto-share can be switched off platform-wide (V2 proposes off).
        autoShareAllowed: features().autoShare && AUTO_SHARE_ELIGIBLE_TIERS.includes(profile.tier),
        verifiedBadge: profile.verifiedBadge,
        portfolioUrls: profile.portfolioUrls,
        socialAccounts: profile.socialAccounts.map((a) => ({
          platform: a.platform,
          handle: a.handle,
          followerCount: a.followerCount,
          connectedAt: a.connectedAt.toISOString(),
        })),
        ...(profile.city ? { city: profile.city } : {}),
        ...(profile.phone ? { phone: profile.phone } : {}),
        ...(profile.email ? { email: profile.email } : {}),
      };

      res.json({ profile: payload });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Profile update. Two rules live here rather than in the UI: at most 3
 * categories (Zod) and the auto-share tier restriction (below, Section 2). A
 * mid/macro/mega creator asking for autoShareContact:true gets a 403, not a
 * silently dropped field.
 */
creatorRouter.patch(
  '/profile',
  ...creatorOnly,
  validateBody(creatorProfileUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updates = req.body as Record<string, unknown>;

      const profile = await CreatorProfile.findById(req.user!.creatorProfileId).select(
        'tier autoShareContact displayName bio categories barterOpen portfolioUrls city',
      );
      if (!profile) throw new NotFoundError('Creator profile not found');

      if (updates.autoShareContact === true && !features().autoShare) {
        throw new ForbiddenError(
          'Auto-share is turned off on Creefi. Share contact manually on each accepted request.',
        );
      }

      if (updates.autoShareContact === true && !AUTO_SHARE_ELIGIBLE_TIERS.includes(profile.tier)) {
        throw new ForbiddenError(
          'Auto-share is available to nano and micro creators only. Share contact manually per proposal.',
        );
      }

      profile.set(updates);
      await profile.save();

      res.json({
        profile: {
          id: profile.id,
          displayName: profile.displayName,
          bio: profile.bio,
          categories: profile.categories,
          tier: profile.tier,
          barterOpen: profile.barterOpen,
          autoShareContact: profile.autoShareContact,
          portfolioUrls: profile.portfolioUrls,
          city: profile.city,
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * The creator's own contact details — the values a ContactReveal releases.
 *
 * Kept off PATCH /profile on purpose: gated fields get their own route so they
 * can never ride along on a general profile update. The response echoes only
 * the caller's own values, scoped by the token's profile id. Clearing a value
 * (null) also stops it reaching any brand already granted it, because reveals
 * read the live field rather than a copy.
 */
creatorRouter.patch(
  '/profile/contact',
  ...creatorOnly,
  validateBody(creatorContactUpdateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { phone, email } = req.body as CreatorContactUpdateInput;
      const $set: Record<string, string> = {};
      const $unset: Record<string, ''> = {};

      if (phone === null) $unset.phone = '';
      else if (phone !== undefined) $set.phone = /^[6-9]\d{9}$/.test(phone) ? `+91${phone}` : phone;
      if (email === null) $unset.email = '';
      else if (email !== undefined) $set.email = email;

      const update: Record<string, unknown> = {};
      if (Object.keys($set).length) update.$set = $set;
      if (Object.keys($unset).length) update.$unset = $unset;

      const profile = await CreatorProfile.findByIdAndUpdate(req.user!.creatorProfileId, update, {
        new: true,
        runValidators: true,
      }).select('+phone +email');
      if (!profile) throw new NotFoundError('Creator profile not found');

      res.json({ phone: profile.phone ?? null, email: profile.email ?? null });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * OAuth connect — PRD 7.3, CLAUDE.md Section 6.1.
 *
 * The body carries an authorization code and nothing else. Follower count and
 * handle are read from the provider server-side, and the tier is recalculated
 * from the result: a creator cannot set their own tier by any path (Rule 12).
 */
creatorRouter.post(
  '/social-accounts/connect',
  ...creatorOnly,
  validateBody(socialConnectSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { platform, code, redirectUri } = req.body as SocialConnectInput;
      const result = await connectSocialAccount(
        req.user!.creatorProfileId!,
        platform,
        code,
        redirectUri,
      );

      res.status(201).json({
        platform,
        followerCount: result.followerCount,
        tier: result.tier,
        tierChanged: result.changed,
        previousTier: result.previousTier,
      });
    } catch (err) {
      if (err instanceof SocialProviderError) {
        next(new BadGatewayError(err.message));
        return;
      }
      next(err);
    }
  },
);

creatorRouter.delete(
  '/social-accounts/:platform',
  ...creatorOnly,
  validateParams(z.object({ platform: socialPlatformSchema })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await disconnectSocialAccount(
        req.user!.creatorProfileId!,
        req.params.platform as SocialPlatform,
      );
      res.json({ tier: result.tier, followerCount: result.followerCount });
    } catch (err) {
      next(err);
    }
  },
);

/* ------------------------------------------------------- proposal inbox ---- */

creatorRouter.get(
  '/proposals/inbox',
  ...creatorOnly,
  validateQuery(inboxListSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(
        await listCreatorInbox(req.user!.creatorProfileId!, req.query as unknown as InboxListInput),
      );
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Accept. Unlocks chat, and releases contact only if auto-share applies
 * (Section 6.4). The response says which of the two happened so the UI does not
 * have to guess.
 */
creatorRouter.post(
  '/proposals/:id/accept',
  ...creatorOnly,
  validateParams(proposalIdParamSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await acceptProposal(req.params.id as string, req.user!.creatorProfileId!);
      res.json({
        status: result.proposal.status,
        chatUnlocked: true,
        autoShared: result.autoShared,
        sharedFields: result.sharedFields,
        creditConsumed: result.creditConsumed,
      });
    } catch (err) {
      next(err);
    }
  },
);

creatorRouter.post(
  '/proposals/:id/decline',
  ...creatorOnly,
  validateParams(proposalIdParamSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await declineProposal(req.params.id as string, req.user!.creatorProfileId!);
      res.json({ status: result.proposal.status, creditReleased: result.creditReleased });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Structured counteroffer (protected credits only, ADR-0006). The brand's
 * credit stays locked and chat stays closed until the brand accepts the
 * counter. Never shares contact on its own.
 */
creatorRouter.post(
  '/proposals/:id/counteroffer',
  ...creatorOnly,
  validateParams(proposalIdParamSchema),
  validateBody(counterofferSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { proposal, creditConsumed } = await counterProposal(
        req.params.id as string,
        req.user!.creatorProfileId!,
        req.body as CounterofferInput,
      );
      res.json({
        status: proposal.status,
        chatUnlocked: false,
        creditConsumed,
        counteroffer: proposal.counteroffer ? counterofferView(proposal.counteroffer) : null,
      });
    } catch (err) {
      next(err);
    }
  },
);

/* -------------------------------------------------------- contact share ---- */

// One of exactly three routes permitted to create a granted ContactReveal.
creatorRouter.post(
  '/proposals/:id/share-contact',
  ...creatorOnly,
  validateParams(proposalIdParamSchema),
  validateBody(shareContactSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const creatorProfileId = req.user!.creatorProfileId!;
      const proposal = await Proposal.findById(req.params.id).select('brandId creatorId status');
      if (!proposal) throw new NotFoundError('Proposal not found');
      if (proposal.creatorId.toString() !== creatorProfileId) {
        throw new ForbiddenError('This proposal was not sent to you');
      }
      // Sharing before accepting would hand contact to a brand the creator has
      // not agreed to work with. Acceptance is the precondition, not the reveal.
      if (proposal.status !== 'accepted') {
        throw new ForbiddenError('Accept the proposal before sharing your contact details');
      }

      const reveal = await grantContactReveal({
        creatorProfileId,
        brandId: proposal.brandId.toString(),
        sharedFields: (req.body as { sharedFields: ShareableContactField[] }).sharedFields,
        method: 'manual',
        proposalId: proposal.id,
      });

      res.status(201).json({ revealId: reveal.id, sharedFields: reveal.sharedFields });
    } catch (err) {
      next(err);
    }
  },
);

// The second. The third is the auto-share branch inside /proposals/:id/accept.
creatorRouter.post(
  '/contact-requests/:id/share-contact',
  ...creatorOnly,
  validateParams(idParam),
  validateBody(shareContactSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const creatorProfileId = req.user!.creatorProfileId!;
      const request = await ContactRequest.findById(req.params.id).select(
        'brandId creatorId status',
      );
      if (!request) throw new NotFoundError('Contact request not found');
      if (request.creatorId.toString() !== creatorProfileId) {
        throw new ForbiddenError('This request is not yours');
      }
      if (request.status !== 'open') {
        throw new ForbiddenError('This request is no longer open');
      }

      const reveal = await grantContactReveal({
        creatorProfileId,
        brandId: request.brandId.toString(),
        sharedFields: (req.body as { sharedFields: ShareableContactField[] }).sharedFields,
        method: 'creator-initiated',
        contactRequestId: request.id,
      });

      res.status(201).json({ revealId: reveal.id, sharedFields: reveal.sharedFields });
    } catch (err) {
      next(err);
    }
  },
);

/** Withdraw a share already given. The landing page promises this works. */
creatorRouter.post(
  '/reveals/:id/revoke',
  ...creatorOnly,
  validateParams(idParam),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const reveal = await revokeContactReveal(req.user!.creatorProfileId!, req.params.id as string);
      res.json({ revealId: reveal.id, status: reveal.status });
    } catch (err) {
      next(err);
    }
  },
);

creatorRouter.get('/reveals', ...creatorOnly, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reveals = await listGrantsByCreator(req.user!.creatorProfileId!);
    res.json({
      reveals: reveals.map((r) => ({
        id: r.id,
        brandId: r.brandId.toString(),
        method: r.method,
        sharedFields: r.sharedFields,
        status: r.status,
        sharedAt: r.sharedAt.toISOString(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

/* ------------------------------------------------- verification & trust ---- */

/** Apply for the Pro Creator badge — PRD 6.8. */
creatorRouter.post(
  '/verification',
  ...creatorOnly,
  validateBody(
    z.object({
      // Storage keys of the creator's own uploads (POST /verification/documents),
      // never the documents themselves.
      kycDocs: z.array(z.string().regex(/^kyc:[a-f0-9]{24}$/)).min(1).max(6),
    }),
  ),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { kycDocs } = req.body as { kycDocs: string[] };
      await assertOwnKeys(req.user!.creatorProfileId!, kycDocs);
      const request = await applyForVerification(req.user!.creatorProfileId!, kycDocs);
      res.status(201).json({ id: request.id, status: request.status });
    } catch (err) {
      next(err);
    }
  },
);



/* ------------------------------------------------------ contact requests ---- */

creatorRouter.post(
  '/contact-requests',
  ...creatorOnly,
  validateBody(createContactRequestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // D03: V2 replaces unsolicited creator outreach with mutual opt-in.
      if (!features().creatorOutreach) throw new FeatureDisabledError('Creator outreach');
      const { brandId, messageText } = req.body as { brandId: string; messageText: string };
      const request = await createContactRequest(
        req.user!.creatorProfileId!,
        brandId,
        messageText,
      );
      res.status(201).json({
        contactRequestId: request.id,
        status: request.status,
        chatUnlocked: true,
        // Reaching out is not revealing — Section 6.5.
        contactShared: false,
      });
    } catch (err) {
      next(err);
    }
  },
);

creatorRouter.delete(
  '/contact-requests/:id',
  ...creatorOnly,
  validateParams(idParam),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const request = await withdrawContactRequest(
        req.user!.creatorProfileId!,
        req.params.id as string,
      );
      res.json({ status: request.status });
    } catch (err) {
      next(err);
    }
  },
);
