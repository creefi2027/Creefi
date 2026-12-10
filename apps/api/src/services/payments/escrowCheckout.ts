import { env } from '../../config/env';
import { PaymentOrder } from '../../models/PaymentOrder';
import { getGateway } from './gateway';

/**
 * Opens the gateway order for an escrow payment.
 *
 * Split out of escrow.ts so that module can be imported by the deal logic
 * without a circular dependency through purchases.ts.
 */
export async function createEscrowCheckout(params: {
  brandId: string;
  dealId: string;
  amountPaise: number;
}) {
  const gatewayOrder = await getGateway().createOrder({
    amountPaise: params.amountPaise,
    receipt: `escrow-${params.dealId}`,
    notes: { dealId: params.dealId, brandId: params.brandId },
  });

  const order = await PaymentOrder.create({
    brandId: params.brandId,
    kind: 'escrow',
    razorpayOrderId: gatewayOrder.id,
    amountPaise: params.amountPaise,
    currency: 'INR',
    status: 'created',
    dealId: params.dealId,
  });

  return {
    paymentOrderId: order.id,
    razorpayOrderId: gatewayOrder.id,
    amountPaise: params.amountPaise,
    currency: 'INR' as const,
    keyId: env().RAZORPAY_KEY_ID,
  };
}
