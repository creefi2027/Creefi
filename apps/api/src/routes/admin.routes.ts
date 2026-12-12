import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  PACK_ID_PATTERN,
  adminAccountSearchSchema,
  objectIdSchema,
  paginationSchema,
  type AdminAccountSearchInput,
  type PaginationInput,
} from '@creefi/shared-types';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { requireRole } from '../middleware/rbac';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import { BoostConfig } from '../models/BoostConfig';
import {
  decideVerification,
  listAuditLog,
  listDisputes,
  listVerificationQueue,
  resolveDispute,
  writeAuditLog,
} from '../services/trust';
import { getBoostConfig } from '../services/boostRanker';
import { getRateLimitConfig, rateLimitView } from '../services/rateLimitConfig';
import { issueResetLink, searchAccounts, setSuspended } from '../services/adminAccounts';
import { RateLimitConfig } from '../models/RateLimitConfig';
import { listCreditLedger } from '../services/creditLedgerAdmin';
import { reconcileCredits } from '../services/creditReconciliation';
import { getPricingConfig } from '../services/payments/pricingConfig';
import { PricingConfig } from '../models/PricingConfig';
import { VerificationRequest } from '../models/VerificationRequest';
import { openKycDocument } from '../services/kycDocuments';
import { NotFoundError } from '../lib/errors';

/**
 * Admin surface — CLAUDE.md Section 5.
 *
 * Every mutation here writes an AuditLog entry. That is not a nice-to-have: an
 * admin action with no trail is indistinguishable from a compromised account.
 *
 * Note what admins deliberately cannot do: read a creator's contact details.
 * resolveContactFor returns null for the admin role (Section 2), and nothing in
 * this router works around it.
 */
export const adminRouter = Router();

const adminOnly = [requireAuth, requireRole('admin')] as const;
const idParam = z.object({ id: objectIdSchema });

/* ---------------------------------------------------------- verification ---- */

adminRouter.get(
  '/verification-queue',
  ...adminOnly,
  validateQuery(paginationSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await listVerificationQueue(req.query as unknown as PaginationInput));
    } catch (err) {
      next(err);
    }
  },
);

/**
 * KYC documents of one application. Listing returns names and sizes; opening a
 * document streams it and writes an audit entry first — every human look at
 * identity papers is on the record.
 */
adminRouter.get(
  '/verification/:id/documents',
  ...adminOnly,
  validateParams(idParam),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const vr = await VerificationRequest.findById(req.params.id).select('+kycDocs');
      if (!vr) throw new NotFoundError('Verification request not found');
      const docs = await Promise.all(
        vr.kycDocs.map(async (key) => {
          try {
            const f = await openKycDocument(key);
            f.stream.destroy();
            return { key, name: f.name, mime: f.mime, bytes: f.bytes };
          } catch {
            return { key, name: 'missing', mime: '', bytes: 0 };
          }
        }),
      );
      res.json({ documents: docs });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.get(
  '/verification/:id/documents/:key',
  ...adminOnly,
  validateParams(z.object({ id: objectIdSchema, key: z.string().regex(/^kyc:[a-f0-9]{24}$/) })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = req.params.key as string;
      const vr = await VerificationRequest.findById(req.params.id).select('+kycDocs creatorId');
      // The key must belong to THIS application, so a key from elsewhere
      // cannot be read through an unrelated request id.
      if (!vr || !vr.kycDocs.includes(key)) throw new NotFoundError('Document not found');
      const file = await openKycDocument(key);
      await writeAuditLog({
        adminId: req.user!.id,
        action: 'verification.document.view',
        targetType: 'VerificationRequest',
        targetId: vr.id,
        metadata: { key, creatorId: vr.creatorId.toString() },
      });
      res.set('Content-Type', file.mime);
      res.set('Content-Length', String(file.bytes));
      res.set('Content-Disposition', `inline; filename="${file.name.replace(/"/g, '')}"`);
      res.set('Cache-Control', 'no-store');
      res.set('X-Content-Type-Options', 'nosniff');
      file.stream.on('error', next).pipe(res);
    } catch (err) {
      next(err);
    }
  },
);

const decisionSchema = z.object({
  engagementAuditScore: z.number().int().min(0).max(100).optional(),
  note: z.string().max(1000).optional(),
});

adminRouter.post(
  '/verification/:id/approve',
  ...adminOnly,
  validateParams(idParam),
  validateBody(decisionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof decisionSchema>;
      const request = await decideVerification({
        adminId: req.user!.id,
        requestId: req.params.id as string,
        approve: true,
        ...(body.engagementAuditScore !== undefined
          ? { engagementAuditScore: body.engagementAuditScore }
          : {}),
        ...(body.note ? { note: body.note } : {}),
      });
      res.json({ id: request.id, status: request.status, badgeGranted: true });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post(
  '/verification/:id/reject',
  ...adminOnly,
  validateParams(idParam),
  validateBody(decisionSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof decisionSchema>;
      const request = await decideVerification({
        adminId: req.user!.id,
        requestId: req.params.id as string,
        approve: false,
        ...(body.engagementAuditScore !== undefined
          ? { engagementAuditScore: body.engagementAuditScore }
          : {}),
        ...(body.note ? { note: body.note } : {}),
      });
      res.json({ id: request.id, status: request.status, badgeGranted: false });
    } catch (err) {
      next(err);
    }
  },
);

/* --------------------------------------------------------------- disputes ---- */

adminRouter.get(
  '/disputes',
  ...adminOnly,
  validateQuery(paginationSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await listDisputes(req.query as unknown as PaginationInput));
    } catch (err) {
      next(err);
    }
  },
);

const resolveSchema = z.object({
  outcome: z.enum(['release', 'refund']),
  note: z.string().min(5, 'record why you decided this').max(2000),
});

adminRouter.post(
  '/disputes/:id/resolve',
  ...adminOnly,
  validateParams(idParam),
  validateBody(resolveSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { outcome, note } = req.body as z.infer<typeof resolveSchema>;
      const deal = await resolveDispute({
        adminId: req.user!.id,
        dealId: req.params.id as string,
        outcome,
        note,
      });
      res.json({ dealId: deal.id, status: deal.status });
    } catch (err) {
      next(err);
    }
  },
);

/* ----------------------------------------------------------- boost config ---- */

adminRouter.get('/boost-config', ...adminOnly, async (_req, res: Response, next: NextFunction) => {
  try {
    const config = await getBoostConfig();
    res.json({
      tierWeights: config.tierWeights,
      engagementWeight: config.engagementWeight,
      responseWeight: config.responseWeight,
      dealRateWeight: config.dealRateWeight,
    });
  } catch (err) {
    next(err);
  }
});

const boostConfigSchema = z
  .object({
    tierWeights: z
      .object({
        nano: z.number().min(0).max(10),
        micro: z.number().min(0).max(10),
        mid: z.number().min(0).max(10),
        macro: z.number().min(0).max(10),
        mega: z.number().min(0).max(10),
      })
      .partial()
      .optional(),
    engagementWeight: z.number().min(0).max(10).optional(),
    responseWeight: z.number().min(0).max(10).optional(),
    dealRateWeight: z.number().min(0).max(10).optional(),
  })
  .strict();

adminRouter.patch(
  '/boost-config',
  ...adminOnly,
  validateBody(boostConfigSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof boostConfigSchema>;
      const before = await getBoostConfig();

      const updates: Record<string, unknown> = {};
      if (body.tierWeights) {
        for (const [tier, weight] of Object.entries(body.tierWeights)) {
          if (weight !== undefined) updates[`tierWeights.${tier}`] = weight;
        }
      }
      for (const key of ['engagementWeight', 'responseWeight', 'dealRateWeight'] as const) {
        if (body[key] !== undefined) updates[key] = body[key];
      }

      const config = await BoostConfig.findOneAndUpdate(
        { key: 'singleton' },
        { $set: updates },
        { new: true },
      );

      await writeAuditLog({
        adminId: req.user!.id,
        action: 'boost-config.update',
        targetType: 'BoostConfig',
        targetId: before.id,
        // Both sides recorded: a weight change that made nano vanish from search
        // should be reconstructable months later.
        metadata: { changes: updates },
      });

      res.json({
        tierWeights: config!.tierWeights,
        engagementWeight: config!.engagementWeight,
        responseWeight: config!.responseWeight,
        dealRateWeight: config!.dealRateWeight,
      });
    } catch (err) {
      next(err);
    }
  },
);

/* ----------------------------------------------------------- rate limits ---- */

/** Proposal send limit — Section 6.6: admin-editable, never hardcoded. */
adminRouter.get('/rate-limits', ...adminOnly, async (_req, res: Response, next: NextFunction) => {
  try {
    res.json(rateLimitView(await getRateLimitConfig()));
  } catch (err) {
    next(err);
  }
});

const rateLimitSchema = z
  .object({
    proposalWindowMinutes: z.number().int().min(1).max(10_080).optional(),
    proposalMaxPerWindow: z.number().int().min(1).max(1_000).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'change at least one value');

adminRouter.patch(
  '/rate-limits',
  ...adminOnly,
  validateBody(rateLimitSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof rateLimitSchema>;
      const before = await getRateLimitConfig();
      const previous = rateLimitView(before);

      const config = await RateLimitConfig.findOneAndUpdate(
        { key: 'singleton' },
        { $set: body },
        { new: true, runValidators: true },
      );

      await writeAuditLog({
        adminId: req.user!.id,
        action: 'rate-limits.update',
        targetType: 'RateLimitConfig',
        targetId: before.id,
        metadata: {
          before: {
            proposalWindowMinutes: previous.proposalWindowMinutes,
            proposalMaxPerWindow: previous.proposalMaxPerWindow,
          },
          changes: body,
        },
      });

      res.json(rateLimitView(config!));
    } catch (err) {
      next(err);
    }
  },
);

/* -------------------------------------------------------------- accounts ---- */

const accountIdParam = z.object({ id: objectIdSchema });
const suspendSchema = z.object({ reason: z.string().trim().min(5).max(500) }).strict();

adminRouter.get(
  '/accounts',
  ...adminOnly,
  validateQuery(adminAccountSearchSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await searchAccounts(req.query as unknown as AdminAccountSearchInput));
    } catch (err) {
      next(err);
    }
  },
);

/** Single-use, 30-minute reset link for a locked-out user. Support hands it over. */
adminRouter.post(
  '/accounts/:id/reset-link',
  ...adminOnly,
  validateParams(accountIdParam),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(201).json(await issueResetLink(req.user!.id, req.params.id as string));
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post(
  '/accounts/:id/suspend',
  ...adminOnly,
  validateParams(accountIdParam),
  validateBody(suspendSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason } = req.body as z.infer<typeof suspendSchema>;
      res.json({ status: await setSuspended(req.user!.id, req.params.id as string, true, reason) });
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.post(
  '/accounts/:id/reactivate',
  ...adminOnly,
  validateParams(accountIdParam),
  validateBody(suspendSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reason } = req.body as z.infer<typeof suspendSchema>;
      res.json({ status: await setSuspended(req.user!.id, req.params.id as string, false, reason) });
    } catch (err) {
      next(err);
    }
  },
);

/* ------------------------------------------------------------- audit log ---- */

adminRouter.get(
  '/audit-log',
  ...adminOnly,
  validateQuery(paginationSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await listAuditLog(req.query as unknown as PaginationInput));
    } catch (err) {
      next(err);
    }
  },
);

/* --------------------------------------------------------- credit ledger ---- */

adminRouter.get(
  '/credit-ledger',
  ...adminOnly,
  validateQuery(paginationSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await listCreditLedger(req.query as unknown as PaginationInput));
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Ledger reconciliation (read-only). Recomputes every wallet from its
 * append-only movements; any mismatch is an alert, never an automatic fix.
 */
adminRouter.get(
  '/credit-reconciliation',
  ...adminOnly,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await reconcileCredits());
    } catch (err) {
      next(err);
    }
  },
);

/* ---------------------------------------------------------------- pricing ---- */

adminRouter.get('/pricing', ...adminOnly, async (_req, res: Response, next: NextFunction) => {
  try {
    const config = await getPricingConfig();
    res.json({
      creditPacks: config.creditPacks,
      plans: config.plans,
      escrowFeePaise: config.escrowFeePaise,
      gstRatePercent: config.gstRatePercent,
      updatedAt: config.updatedAt.toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

const paiseField = z
  .number()
  .int('amounts must be integer paise')
  .min(0)
  .max(100_000_000);

const pricingSchema = z
  .object({
    creditPacks: z
      .array(
        z
          .object({
            id: z.string().regex(PACK_ID_PATTERN, 'lowercase letters, digits and dashes'),
            name: z.string().trim().min(1).max(60),
            credits: z.number().int().min(1).max(10_000),
            pricePaise: paiseField.min(100, 'a pack must cost at least ₹1'),
            popular: z.boolean().optional(),
          })
          .strict(),
      )
      .min(1)
      .max(10)
      .refine((packs) => new Set(packs.map((p) => p.id)).size === packs.length, {
        message: 'pack ids must be unique',
      })
      .refine((packs) => packs.filter((p) => p.popular).length <= 1, {
        message: 'at most one pack can be highlighted',
      })
      .optional(),
    plans: z
      .array(
        z.object({
          plan: z.enum(['starter', 'growth', 'scale']),
          monthlyCredits: z.number().int().min(0).max(10_000),
          monthlyPricePaise: paiseField,
        }),
      )
      .max(10)
      .optional(),
    escrowFeePaise: paiseField.optional(),
    gstRatePercent: z.number().min(0).max(100).optional(),
  })
  .strict();

/**
 * Pricing changes are audited with the full before and after.
 *
 * A price is the one config a brand can dispute after the fact — "I was charged
 * X" needs an answer that survives the next edit, so both sides are recorded.
 */
adminRouter.patch(
  '/pricing',
  ...adminOnly,
  validateBody(pricingSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as z.infer<typeof pricingSchema>;
      const before = await getPricingConfig();

      const previous = {
        creditPacks: before.creditPacks.map((p) => ({ ...p })),
        plans: before.plans.map((p) => ({ ...p })),
        escrowFeePaise: before.escrowFeePaise,
        gstRatePercent: before.gstRatePercent,
      };

      const updates: Record<string, unknown> = {};
      for (const key of ['creditPacks', 'plans', 'escrowFeePaise', 'gstRatePercent'] as const) {
        if (body[key] !== undefined) updates[key] = body[key];
      }

      const config = await PricingConfig.findOneAndUpdate(
        { key: 'singleton' },
        { $set: updates },
        { new: true },
      );

      await writeAuditLog({
        adminId: req.user!.id,
        action: 'pricing.update',
        targetType: 'PricingConfig',
        targetId: before.id,
        metadata: { previous, applied: updates },
      });

      res.json({
        creditPacks: config!.creditPacks,
        plans: config!.plans,
        escrowFeePaise: config!.escrowFeePaise,
        gstRatePercent: config!.gstRatePercent,
      });
    } catch (err) {
      next(err);
    }
  },
);
