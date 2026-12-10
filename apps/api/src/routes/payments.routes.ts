import { Router, type NextFunction, type Request, type Response } from 'express';
import { paymentConfirmSchema, type PaymentConfirmInput } from '@creefi/shared-types';
import { requireAuth } from '../middleware/auth';
import { requireBrandProfile, requireRole } from '../middleware/rbac';
import { validateBody } from '../middleware/validate';
import { ForbiddenError, NotFoundError } from '../lib/errors';
import { PaymentOrder } from '../models/PaymentOrder';
import { verifyPaymentSignature, verifyWebhookSignature } from '../services/payments/gateway';
import { fulfilPayment } from '../services/payments/purchases';

export const paymentsRouter = Router();

/**
 * Client-side confirmation after Razorpay's checkout handler returns.
 *
 * The signature is checked before anything else — CLAUDE.md Section 6.7. Without
 * it a brand could POST any order id and be handed credits, because a forged
 * confirmation is otherwise indistinguishable from a real one.
 *
 * This is a convenience path for a responsive UI. The webhook below is the
 * authoritative one: a browser that closes mid-redirect must not cost a brand
 * the credits they paid for, and fulfilment is idempotent so both can fire.
 */
paymentsRouter.post(
  '/payments/confirm',
  requireAuth,
  requireRole('brand'),
  requireBrandProfile,
  validateBody(paymentConfirmSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as PaymentConfirmInput;

      if (!verifyPaymentSignature(body)) {
        throw new ForbiddenError('Payment signature did not verify');
      }

      // Confirming someone else's order must not credit your wallet.
      const order = await PaymentOrder.findOne({ razorpayOrderId: body.razorpayOrderId }).select(
        'brandId',
      );
      if (order && order.brandId.toString() !== req.user!.brandProfileId) {
        throw new ForbiddenError('That payment belongs to another account');
      }

      const result = await fulfilPayment({
        razorpayOrderId: body.razorpayOrderId,
        razorpayPaymentId: body.razorpayPaymentId,
      });

      res.json({
        status: result.order.status,
        alreadyFulfilled: result.alreadyFulfilled,
        creditsAdded: result.creditsAdded,
        ...(result.invoiceNumber ? { invoiceNumber: result.invoiceNumber } : {}),
      });
    } catch (err) {
      next(err);
    }
  },
);

/**
 * Razorpay webhook. Unauthenticated by necessity — Razorpay has no Creefi token
 * — so the HMAC signature over the raw body is the entire authentication.
 *
 * Requires the raw body, which app.ts preserves for this path only: JSON.parse
 * followed by JSON.stringify does not round-trip byte-for-byte, and a
 * re-serialised body produces a different HMAC.
 */
paymentsRouter.post(
  '/payments/webhook',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const raw = (req as Request & { rawBody?: string }).rawBody ?? '';

      if (typeof signature !== 'string' || !verifyWebhookSignature(raw, signature)) {
        // 400, not 401: Razorpay retries on 5xx, and a bad signature will never
        // become a good one.
        res.status(400).json({ error: { code: 'BAD_SIGNATURE', message: 'Invalid signature' } });
        return;
      }

      const event = JSON.parse(raw) as {
        event?: string;
        payload?: { payment?: { entity?: { order_id?: string; id?: string } } };
      };

      const entity = event.payload?.payment?.entity;

      if (event.event === 'payment.captured' && entity?.order_id && entity.id) {
        try {
          await fulfilPayment({
            razorpayOrderId: entity.order_id,
            razorpayPaymentId: entity.id,
          });
        } catch (err) {
          // A verified event for an order we have no record of. Retrying will
          // never produce one, so answering non-2xx would only make Razorpay
          // redeliver forever. Record it and move on.
          if (err instanceof NotFoundError) {
            // eslint-disable-next-line no-console -- needs an operator's eyes
            console.error(
              `[webhook] verified payment.captured for unknown order ${entity.order_id}`,
            );
          } else {
            throw err;
          }
        }
      }

      if (event.event === 'payment.failed' && entity?.order_id) {
        await PaymentOrder.updateOne(
          { razorpayOrderId: entity.order_id, status: 'created' },
          { $set: { status: 'failed' } },
        );
      }

      // Always 200 on a verified event. A non-2xx makes Razorpay retry, and
      // there is nothing to retry once we have recorded what happened.
      res.json({ received: true });
    } catch (err) {
      next(err);
    }
  },
);
