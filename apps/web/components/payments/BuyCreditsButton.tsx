"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircleIcon, CheckCircle2Icon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { confirmPayment, startCreditPurchase, startSubscription } from "@/app/actions/payments";

/** Razorpay's checkout widget, loaded on demand rather than on every page. */
const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the payment widget."));
    document.body.appendChild(script);
  });
}

/**
 * One checkout button for both products. Pass `packId` for a credit pack or
 * `plan` for a month of a subscription plan — the client names the product,
 * never a price (Section 6.7).
 */
export function BuyCreditsButton({
  packId,
  plan,
  label,
  cta,
  variant = "default",
}: {
  packId?: string;
  plan?: string;
  label: string;
  /** Button text; defaults to "Buy <label>". */
  cta?: string;
  variant?: "default" | "outline";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const buy = async () => {
    setBusy(true);
    setError(null);
    setDone(null);

    try {
      const { session, error: startError } = plan
        ? await startSubscription(plan)
        : await startCreditPurchase(packId ?? "");
      if (startError || !session) {
        setError(startError ?? "Could not start checkout.");
        return;
      }

      await loadCheckout();

      const checkout = new window.Razorpay!({
        key: session.keyId,
        order_id: session.razorpayOrderId,
        amount: session.amountPaise,
        currency: session.currency,
        name: "Creefi",
        description: plan ? `${label} plan — one month` : `${label} credit pack`,
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          // Every field here is verified server-side before a credit moves.
          const result = await confirmPayment({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });

          if (result.error) setError(result.error);
          else {
            setDone(
              `${plan ? "Plan active. " : ""}${result.creditsAdded} credits added.${
                result.invoiceNumber ? ` Invoice ${result.invoiceNumber}.` : ""
              }`,
            );
            router.refresh();
          }
        },
        modal: { ondismiss: () => setBusy(false) },
        theme: { color: "#005BD6" },
      });

      checkout.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed to open.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {done && (
        <Alert>
          <CheckCircle2Icon />
          <AlertDescription>{done}</AlertDescription>
        </Alert>
      )}

      <Button size="lg" variant={variant} className="w-full" onClick={buy} disabled={busy}>
        {busy ? "Opening checkout…" : (cta ?? `Buy ${label}`)}
      </Button>
    </div>
  );
}
