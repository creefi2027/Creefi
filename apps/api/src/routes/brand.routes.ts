import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  createEscrowSchema,
  createProposalSchema,
  idempotencyKeySchema,
  objectIdSchema,
  proposalListSchema,
  purchaseCreditsSchema,
  subscriptionCheckoutSchema,
  type CreateEscrowInput,
  type CreateProposalInput,
  type CreditBalance,
  type ProposalListInput,
  type PurchaseCreditsInput,
  type SubscriptionCheckoutInput,
} from '@creefi/shared-types';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import { requireBrandProfile, requireRole } from '../middleware/rbac';
import { proposalRateLimiter } from '../middleware/rateLimit';
import { currentSubscription } from '../services/subscriptions';
import { validateBody, validateParams, validateQuery } from '../middleware/validate';
import {
  BadGatewayError,
  FeatureDisabledError,
  NotFoundError,
  NotImplementedError,
  ValidationError,
} from '../lib/errors';
import { features } from '../config/features';
import {
  acceptCounteroffer,
  declineCounteroffer,
  sendProtectedProposal,
  withdrawProposal,
} from '../services/proposalLifecycle';
import { listBrandContactRequests } from '../services/creatorInbox';
import { GatewayError } from '../services/payments/gateway';
import { createCreditPackOrder, createSubscriptionOrder } from '../services/payments/purchases';
import { createEscrowDeal, escrowQuote, releaseEscrow } from '../services/payments/escrow';
import { listInvoices } from '../services/payments/invoicing';
import { publicCatalogue } from '../services/payments/pricingConfig';
import { CreatorProfile } from '../models/CreatorProfile';
import { CreditWallet } from '../models/CreditWallet';
import { spendCreditAndCreateProposal } from '../services/creditLedger';
import { counterofferView, listBrandProposals } from '../services/proposalQueries';

/**
 * Brand surface — CLAUDE.md Section 5.
 *
 * Guards are attached per route, not with router.use(). Router-level middleware
 * runs for every request under the mount point even when no route matches, which
 * would make this router reject a creator's request before the creator router
 * ever saw it.
 */
export const brandRouter = Router();

const brandOnly = [requireAuth, requireRole('brand'), requireBrandProfile] as const;

/**
 * Send a proposal.
 *
 * V1 (default): one credit charged on send regardless of outcome (PRD 6.3).
 * Protected credits (FEATURE_PROTECTED_CREDITS, ADR-0002): one credit reserved,
 * consumed only on accept/counteroffer, released otherwise; an Idempotency-Key
 * header is required so a retried send never reserves twice.
 *
 * The rate limiter runs before any transaction opens (Rule 13), so a blocked
 * send never touches the wallet.
 */
brandRouter.post(
  '/proposals',
  ...brandOnly,
  proposalRateLimiter,
  validateBody(createProposalSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { creatorId, briefText } = req.body as CreateProposalInput;

      // Confirm the target exists before touching the wallet.
      const creator = await CreatorProfile.findById(creatorId).select('_id deletedAt');
      if (!creator || creator.deletedAt) throw new NotFoundError('Creator not found');

      if (features().protectedCredits) {
        const key = idempotencyKeySchema.safeParse(req.header('Idempotency-Key'));
        if (!key.success) {
          throw new ValidationError([
            { path: 'headers.idempotency-key', message: 'Idempotency-Key header is required' },
          ]);
        }
        const result = await sendProtectedProposal({
          brandId: req.user!.brandProfileId!,
          creatorId,
          briefText,
          idempotencyKey: key.data,
        });
        res.status(result.replayed ? 200 : 201).json({
          proposalId: result.proposalId,
          status: result.status,
          chargePath: result.chargePath,
          expiresAt: result.expiresAt,
          creditsRemaining: result.balance,
          creditsReserved: result.reserved,
          replayed: result.replayed,
        });
        return;
      }

      const result = await spendCreditAndCreateProposal({
        brandId: req.user!.brandProfileId!,
        creatorId,
        briefText,
      });

      res.status(201).json({
        proposalId: result.proposalId,
        creditsRemaining: result.balanceAfter,
        status: 'sent',
        chargePath: 'spend',
      });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Withdraw a pending protected request; a reserved credit returns (a free
 * request has none). Charge-on-send (V1) proposals cannot be withdrawn.
 */
brandRouter.post(
  '/proposals/:id/withdraw',
  ...brandOnly,
  validateParams(z.object({ id: objectIdSchema })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { proposal, creditReleased } = await withdrawProposal(
        req.params.id as string,
        req.user!.brandProfileId!,
      );
      res.json({ status: proposal.status, creditReleased });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Answer a creator's counteroffer (ADR-0006). Accept consumes the locked
 * credit and unlocks chat; decline releases it. Contact is never shared here.
 */
brandRouter.post(
  '/proposals/:id/counter/accept',
  ...brandOnly,
  validateParams(z.object({ id: objectIdSchema })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { proposal, creditConsumed } = await acceptCounteroffer(
        req.params.id as string,
        req.user!.brandProfileId!,
      );
      res.json({
        status: proposal.status,
        chatUnlocked: true,
        creditConsumed,
        counteroffer: proposal.counteroffer ? counterofferView(proposal.counteroffer) : null,
      });
    } catch (err) {
      next(err);
    }
  },
);

brandRouter.post(
  '/proposals/:id/counter/decline',
  ...brandOnly,
  validateParams(z.object({ id: objectIdSchema })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { proposal, creditReleased } = await declineCounteroffer(
        req.params.id as string,
        req.user!.brandProfileId!,
      );
      res.json({ status: proposal.status, creditReleased });
    } catch (err) {
      next(err);
    }
  },
);

brandRouter.get(
  '/proposals',
  ...brandOnly,
  validateQuery(proposalListSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const list = await listBrandProposals(
        req.user!.brandProfileId!,
        req.query as unknown as ProposalListInput,
      );
      res.json(list);
    } catch (err) {
      next(err);
    }
  },
);

brandRouter.get(
  '/credits/balance',
  ...brandOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const wallet = await CreditWallet.findOne({ brandId: req.user!.brandProfileId });
      if (!wallet) throw new NotFoundError('No credit wallet for this brand');

      const payload: CreditBalance = {
        balance: wallet.balance,
        reserved: wallet.reserved ?? 0,
        // Newest first, trimmed — the full ledger is an admin surface (Sprint 7).
        transactions: [...wallet.transactions]
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(0, 25)
          .map((t) => ({
            type: t.type,
            amount: t.amount,
            ...(t.ref ? { ref: t.ref.toString() } : {}),
            createdAt: t.createdAt.toISOString(),
          })),
      };

      res.json(payload);
    } catch (err) {
      next(err);
    }
  },
);

/** Opens a Razorpay order for a credit pack. Price comes from the server catalogue. */
brandRouter.post(
  '/credits/purchase',
  ...brandOnly,
  validateBody(purchaseCreditsSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { packId } = req.body as PurchaseCreditsInput;
      res.status(201).json(await createCreditPackOrder(req.user!.brandProfileId!, packId));
    } catch (err) {
      if (err instanceof GatewayError) return next(new BadGatewayError(err.message));
      next(err);
    }
  },
);

brandRouter.post(
  '/subscriptions/checkout',
  ...brandOnly,
  validateBody(subscriptionCheckoutSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { plan } = req.body as SubscriptionCheckoutInput;
      res.status(201).json(await createSubscriptionOrder(req.user!.brandProfileId!, plan));
    } catch (err) {
      if (err instanceof GatewayError) return next(new BadGatewayError(err.message));
      next(err);
    }
  },
);

/**
 * Pricing catalogue — public (founder decision Q6). Anyone can read prices; the
 * live config is the single source, so an admin change reaches the public
 * pricing page, the portal and the checkout at the same moment.
 */
/** The brand's plan, if any. Plans are prepaid monthly and lapse unless renewed. */
brandRouter.get(
  '/subscriptions/current',
  ...brandOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json({ subscription: await currentSubscription(req.user!.brandProfileId!) });
    } catch (err) {
      next(err);
    }
  },
);

brandRouter.get('/pricing', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(await publicCatalogue());
  } catch (err) {
    next(err);
  }
});

brandRouter.get(
  '/invoices',
  ...brandOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const invoices = await listInvoices(req.user!.brandProfileId!);
      res.json({
        invoices: invoices.map((i) => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          subtotalPaise: i.subtotalPaise,
          gstPaise: i.gstPaise,
          totalPaise: i.totalPaise,
          gstRate: i.gstRate,
          placeOfSupply: i.placeOfSupply,
          issuedAt: i.issuedAt.toISOString(),
        })),
      });
    } catch (err) {
      next(err);
    }
  },
);

/* ------------------------------------------------------- optional escrow ---- */

brandRouter.post(
  '/deals/escrow',
  ...brandOnly,
  validateBody(createEscrowSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // D14: escrow is deferred in V2 pending legal/provider review.
      if (!features().escrow) throw new FeatureDisabledError('Escrow');
      const { proposalId, amountPaise } = req.body as CreateEscrowInput;
      const { deal, checkout } = await createEscrowDeal({
        brandId: req.user!.brandProfileId!,
        proposalId,
        amountPaise,
      });

      res.status(201).json({ dealId: deal.id, quote: await escrowQuote(amountPaise), checkout });
    } catch (err) {
      if (err instanceof GatewayError) return next(new BadGatewayError(err.message));
      next(err);
    }
  },
);

brandRouter.post(
  '/deals/:id/release',
  ...brandOnly,
  validateParams(z.object({ id: objectIdSchema })),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const deal = await releaseEscrow(req.user!.brandProfileId!, req.params.id as string);
      res.json({ dealId: deal.id, status: deal.status });
    } catch (err) {
      next(err);
    }
  },
);

brandRouter.post('/placements/feature', ...brandOnly, (_req, _res, next) =>
  next(new NotImplementedError('Sprint 7')),
);



/** Creator-initiated requests waiting on this brand — PRD 6.5(b). */
brandRouter.get(
  '/contact-requests',
  ...brandOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await listBrandContactRequests(req.user!.brandProfileId!));
    } catch (err) {
      next(err);
    }
  },
);
