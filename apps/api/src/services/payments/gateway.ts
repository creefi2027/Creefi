import crypto from 'node:crypto';
import { env } from '../../config/env';

/**
 * Payment gateway boundary.
 *
 * Razorpay sits behind this interface so the suite can exercise Creefi's rules —
 * signature verification, idempotent fulfilment, integer paise — without
 * reaching their servers. The signature maths is real either way; only the
 * network calls are swappable.
 */
export interface GatewayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export interface PaymentGateway {
  createOrder(params: {
    amountPaise: number;
    receipt: string;
    notes?: Record<string, string>;
  }): Promise<GatewayOrder>;
}

export class GatewayError extends Error {
  constructor(message: string) {
    super(`razorpay: ${message}`);
    this.name = 'GatewayError';
  }
}

const RAZORPAY_ORDERS_URL = 'https://api.razorpay.com/v1/orders';

export const razorpayGateway: PaymentGateway = {
  async createOrder({ amountPaise, receipt, notes }) {
    const config = env();
    const auth = Buffer.from(`${config.RAZORPAY_KEY_ID}:${config.RAZORPAY_KEY_SECRET}`).toString(
      'base64',
    );

    const res = await fetch(RAZORPAY_ORDERS_URL, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      // Razorpay takes the amount in the smallest currency unit — paise — which
      // is the same integer we store, so no conversion happens anywhere.
      body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt, notes: notes ?? {} }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new GatewayError(`order creation failed (${res.status}) ${body.slice(0, 200)}`);
    }

    const order = (await res.json()) as GatewayOrder;
    if (!order.id) throw new GatewayError('order response carried no id');
    return order;
  },
};

let active: PaymentGateway = razorpayGateway;

export const getGateway = (): PaymentGateway => active;
export const setGatewayForTesting = (gateway: PaymentGateway): void => {
  active = gateway;
};
export const resetGateway = (): void => {
  active = razorpayGateway;
};

/* ------------------------------------------------------------ signatures ---- */

/** Constant-time compare. A fast-exit compare leaks the secret one byte at a time. */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

/**
 * Verifies the checkout handler's signature — HMAC-SHA256 of
 * "<order_id>|<payment_id>" keyed with the API secret.
 *
 * Without this a client could POST any order id and be handed credits: the
 * confirmation call is otherwise indistinguishable from a forged one.
 */
export function verifyPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const expected = crypto
    .createHmac('sha256', env().RAZORPAY_KEY_SECRET)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest('hex');

  return safeEqual(expected, params.razorpaySignature);
}

/** Verifies a webhook body against RAZORPAY_WEBHOOK_SECRET. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const expected = crypto
    .createHmac('sha256', env().RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  return safeEqual(expected, signature);
}
