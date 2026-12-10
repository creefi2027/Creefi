"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiPost } from "@/lib/apiServer";

export interface CheckoutSession {
  paymentOrderId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
  keyId: string;
}

export interface CheckoutState {
  session?: CheckoutSession;
  error?: string;
}

export interface ConfirmState {
  ok?: boolean;
  error?: string;
  creditsAdded?: number;
  invoiceNumber?: string;
}

/**
 * Opens a Razorpay order. The client sends a pack id and gets back an order —
 * never a price it chose (CLAUDE.md Section 6.7).
 */
export async function startCreditPurchase(packId: string): Promise<CheckoutState> {
  try {
    const session = await apiPost<CheckoutSession>("/credits/purchase", { packId });
    return { session };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 502) {
        return { error: "The payment gateway is not reachable right now. Try again shortly." };
      }
      return { error: err.message };
    }
    return { error: "Could not start checkout." };
  }
}

export async function startSubscription(plan: string): Promise<CheckoutState> {
  try {
    const session = await apiPost<CheckoutSession>("/subscriptions/checkout", { plan });
    return { session };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not start checkout." };
  }
}

/**
 * Hands Razorpay's handler response to the API, which verifies the signature
 * before crediting anything. The browser is not trusted here — this call proves
 * nothing on its own, and the webhook remains the authoritative path.
 */
export async function confirmPayment(payload: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<ConfirmState> {
  try {
    const result = await apiPost<{
      creditsAdded: number;
      alreadyFulfilled: boolean;
      invoiceNumber?: string;
    }>("/payments/confirm", payload);

    revalidatePath("/client/credits");
    revalidatePath("/client/dashboard");

    return {
      ok: true,
      creditsAdded: result.creditsAdded,
      ...(result.invoiceNumber ? { invoiceNumber: result.invoiceNumber } : {}),
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) {
      return { error: "That payment could not be verified. Nothing has been charged to you." };
    }
    return {
      error:
        "We could not confirm the payment here. If your card was charged, the credits will land automatically — the gateway notifies us separately.",
    };
  }
}
