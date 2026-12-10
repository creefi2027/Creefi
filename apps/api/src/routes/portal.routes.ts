import express, { Router, type NextFunction, type Request, type Response } from 'express';
import {
  brandDirectoryQuerySchema,
  brandProfileUpdateSchema,
  changePasswordSchema,
  deleteAccountSchema,
  objectIdSchema,
  socialAuthorizeQuerySchema,
  type BrandDirectoryQuery,
  type BrandProfileUpdateInput,
} from '@creefi/shared-types';
import { z } from 'zod';
import { corsOrigins, env } from '../config/env';
import { features } from '../config/features';
import { FeatureDisabledError, ValidationError } from '../lib/errors';
import { requireAuth } from '../middleware/auth';
import { requireBrandProfile, requireCreatorProfile, requireRole } from '../middleware/rbac';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { VerificationRequest } from '../models/VerificationRequest';
import { changePassword, deleteAccount, exportAccount, type Caller } from '../services/account';
import { KYC_MAX_BYTES, KYC_MIME_TYPES, listKycDocuments, removeKycDocument, uploadKycDocument } from '../services/kycDocuments';
import {
  declineContactRequest,
  getBrandProfile,
  listCreatorContactRequests,
  listOutreachBrands,
  listThreads,
  updateBrandProfile,
} from '../services/outreach';
import { authorizeUrl } from '../services/socialAuthorize';

/**
 * Portal completion (2026-12-11): brand settings, the creator-side brand
 * directory, the thread list, KYC uploads, the social OAuth start, and
 * account self-service (DPDP). Every route has an explicit role guard (Rule 8)
 * and Zod on every input (Rule 6).
 */
export const portalRouter = Router();

const brandOnly = [requireAuth, requireRole('brand'), requireBrandProfile] as const;
const creatorOnly = [requireAuth, requireRole('creator'), requireCreatorProfile] as const;
const partyOnly = [requireAuth, requireRole('brand', 'creator')] as const;

const caller = (req: Request): Caller => ({
  id: req.user!.id,
  role: req.user!.role as Caller['role'],
  ...(req.user!.brandProfileId ? { brandProfileId: req.user!.brandProfileId } : {}),
  ...(req.user!.creatorProfileId ? { creatorProfileId: req.user!.creatorProfileId } : {}),
});

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

/* ------------------------------------------------------------ brand side ---- */

portalRouter.get(
  '/brand/profile',
  ...brandOnly,
  wrap(async (req, res) => {
    res.json(await getBrandProfile(req.user!.brandProfileId!, req.user!.id));
  }),
);

portalRouter.patch(
  '/brand/profile',
  ...brandOnly,
  validateBody(brandProfileUpdateSchema),
  wrap(async (req, res) => {
    res.json(
      await updateBrandProfile(req.user!.brandProfileId!, req.user!.id, req.body as BrandProfileUpdateInput),
    );
  }),
);

/** Brand closes a creator's outreach; the thread re-locks. */
portalRouter.post(
  '/contact-requests/:id/decline',
  ...brandOnly,
  validateParams(z.object({ id: objectIdSchema })),
  wrap(async (req, res) => {
    const r = await declineContactRequest(req.user!.brandProfileId!, req.params.id as string);
    res.json({ status: r.status, chatUnlocked: false });
  }),
);

/* ---------------------------------------------------------- creator side ---- */

/** Brands that opted in to creator outreach (D03) — company, city, industry only. */
portalRouter.get(
  '/brands',
  ...creatorOnly,
  validateQuery(brandDirectoryQuerySchema),
  wrap(async (req, res) => {
    if (!features().creatorOutreach) throw new FeatureDisabledError('Creator outreach');
    res.json(
      await listOutreachBrands(req.user!.creatorProfileId!, req.query as unknown as BrandDirectoryQuery),
    );
  }),
);

portalRouter.get(
  '/contact-requests/mine',
  ...creatorOnly,
  wrap(async (req, res) => {
    res.json(await listCreatorContactRequests(req.user!.creatorProfileId!));
  }),
);

/** The creator's own verification state and uploaded documents (names only). */
portalRouter.get(
  '/verification',
  ...creatorOnly,
  wrap(async (req, res) => {
    const creatorId = req.user!.creatorProfileId!;
    const [latest, documents] = await Promise.all([
      VerificationRequest.findOne({ creatorId }).sort({ createdAt: -1 }).select('status createdAt'),
      listKycDocuments(creatorId),
    ]);
    res.json({
      latest: latest ? { id: latest.id as string, status: latest.status, createdAt: latest.createdAt.toISOString() } : null,
      documents,
      limits: { maxBytes: KYC_MAX_BYTES, mimeTypes: KYC_MIME_TYPES },
    });
  }),
);

/**
 * Upload one KYC document as the raw request body. The type is decided by the
 * file's own bytes, not the header (services/kycDocuments).
 */
portalRouter.post(
  '/verification/documents',
  ...creatorOnly,
  express.raw({ type: () => true, limit: KYC_MAX_BYTES }),
  wrap(async (req, res) => {
    const name = z.string().max(200).catch('document').parse(req.header('x-file-name') ?? 'document');
    const doc = await uploadKycDocument(req.user!.creatorProfileId!, req.body as Buffer, decodeURIComponent(name));
    res.status(201).json(doc);
  }),
);

portalRouter.delete(
  '/verification/documents/:key',
  ...creatorOnly,
  validateParams(z.object({ key: z.string().regex(/^kyc:[a-f0-9]{24}$/) })),
  wrap(async (req, res) => {
    await removeKycDocument(req.user!.creatorProfileId!, req.params.key as string);
    res.status(204).end();
  }),
);

/**
 * Start the social OAuth flow: the provider URL for this platform. The web
 * keeps `state` in an httpOnly cookie and checks it on the callback (CSRF).
 * The redirect must point back at one of Creefi's own origins.
 */
portalRouter.get(
  '/social-accounts/authorize-url',
  ...creatorOnly,
  validateQuery(socialAuthorizeQuerySchema),
  wrap(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof socialAuthorizeQuerySchema>;
    const origin = new URL(q.redirectUri).origin;
    if (!corsOrigins(env()).includes(origin)) {
      throw new ValidationError([{ field: 'redirectUri', message: 'redirect must return to Creefi' }]);
    }
    res.json({ url: authorizeUrl(q.platform, q.redirectUri, q.state) });
  }),
);

/* ------------------------------------------------------------- both sides -- */

/** Every unlocked conversation for the caller, newest activity first. */
portalRouter.get(
  '/threads',
  ...partyOnly,
  wrap(async (req, res) => {
    const u = req.user!;
    if (u.role === 'brand') {
      if (!u.brandProfileId) {
        res.json({ threads: [] });
        return;
      }
      res.json(await listThreads({ role: 'brand', brandId: u.brandProfileId }, u.id));
      return;
    }
    if (!u.creatorProfileId) {
      res.json({ threads: [] });
      return;
    }
    res.json(await listThreads({ role: 'creator', creatorId: u.creatorProfileId }, u.id));
  }),
);

/* ---------------------------------------------------------------- account -- */

portalRouter.post(
  '/account/password',
  requireAuth,
  validateBody(changePasswordSchema),
  wrap(async (req, res) => {
    const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string };
    await changePassword(req.user!.id, currentPassword, newPassword);
    res.json({ ok: true });
  }),
);

/** DPDP: the caller's own data, as a downloadable JSON document. */
portalRouter.get(
  '/account/export',
  requireAuth,
  wrap(async (req, res) => {
    const data = await exportAccount(caller(req));
    res.set('Cache-Control', 'no-store');
    res.set('Content-Disposition', `attachment; filename="creefi-export-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(data);
  }),
);

/** DPDP: delete the account. Password + typed confirmation; irreversible. */
portalRouter.delete(
  '/account',
  requireAuth,
  validateBody(deleteAccountSchema),
  wrap(async (req, res) => {
    const { password } = req.body as { password: string };
    const summary = await deleteAccount(caller(req), password);
    res.json({ deleted: true, ...summary });
  }),
);
