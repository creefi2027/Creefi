"use server";

import { revalidatePath } from "next/cache";
import { objectIdFrom } from "@/lib/ids";
import { ApiError, apiPost } from "@/lib/apiServer";

export interface SendProposalState {
  ok?: boolean;
  error?: string;
  creditsRemaining?: number;
  creditsReserved?: number;
  chargePath?: "spend" | "reserve" | "free";
  expiresAt?: string;
}

const refreshBrand = () => {
  revalidatePath("/client/proposals");
  revalidatePath("/client/credits");
  revalidatePath("/client/dashboard");
};

/**
 * Send a proposal. The whole credit transaction happens in the API.
 *
 * The Idempotency-Key is minted in the browser when the form opens and sent on
 * every submit of that form, so a double-click or a retry after a network blip
 * can never reserve or spend twice (acceptance T15).
 */
export async function sendProposalAction(
  _prev: SendProposalState,
  formData: FormData,
): Promise<SendProposalState> {
  const creatorId = String(formData.get("creatorId") ?? "");
  const briefText = String(formData.get("briefText") ?? "").trim();
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "");

  if (briefText.length < 20) {
    return { error: "Add a little more detail — at least 20 characters." };
  }

  try {
    const result = await apiPost<{
      proposalId: string;
      creditsRemaining: number;
      creditsReserved?: number;
      chargePath?: "spend" | "reserve" | "free";
      expiresAt?: string;
    }>(
      "/proposals",
      { creatorId, briefText },
      idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
    );

    refreshBrand();

    return {
      ok: true,
      creditsRemaining: result.creditsRemaining,
      ...(result.creditsReserved !== undefined ? { creditsReserved: result.creditsReserved } : {}),
      ...(result.chargePath ? { chargePath: result.chargePath } : {}),
      ...(result.expiresAt ? { expiresAt: result.expiresAt } : {}),
    };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 402) {
        return { error: "You are out of credits. Buy a pack to keep sending requests." };
      }
      if (err.status === 429) {
        return { error: "You have sent a lot of requests recently. Try again shortly." };
      }
      if (err.status === 401) {
        return { error: "Please sign in as a brand to send a request." };
      }
      if (err.code === "DUPLICATE_PENDING") {
        return {
          error:
            "You already have a request waiting with this creator. Withdraw it or wait for a reply.",
        };
      }
      return { error: err.message };
    }
    return { error: "Could not send the request. Please try again." };
  }
}

export interface WithdrawState {
  ok?: boolean;
  error?: string;
  message?: string;
}

/** Withdraw a pending request; the reserved credit returns to the wallet. */
export async function withdrawProposalAction(
  _prev: WithdrawState,
  formData: FormData,
): Promise<WithdrawState> {
  const id = objectIdFrom(formData, "proposalId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };
  try {
    const res = await apiPost<{ creditReleased: boolean }>(`/proposals/${id}/withdraw`, {});
    refreshBrand();
    return {
      ok: true,
      message: res.creditReleased
        ? "Withdrawn. The reserved credit is back in your balance."
        : "Withdrawn.",
    };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not withdraw this request." };
  }
}

/**
 * Answer a creator's counteroffer (ADR-0006). Accepting uses the locked credit
 * and opens the chat; declining returns the credit. Contact is never shared
 * by either — only the creator can do that.
 */
export async function counterDecisionAction(
  _prev: WithdrawState,
  formData: FormData,
): Promise<WithdrawState> {
  const id = objectIdFrom(formData, "proposalId");
  const decision = formData.get("decision");
  if (!id || (decision !== "accept" && decision !== "decline")) {
    return { error: "That request is not valid. Refresh and try again." };
  }
  try {
    if (decision === "accept") {
      await apiPost(`/proposals/${id}/counter/accept`, {});
      refreshBrand();
      revalidatePath(`/chat/proposal/${id}`);
      return { ok: true, message: "Counter accepted. 1 credit used — the chat is open." };
    }
    const res = await apiPost<{ creditReleased: boolean }>(`/proposals/${id}/counter/decline`, {});
    refreshBrand();
    return {
      ok: true,
      message: res.creditReleased
        ? "Counter declined. The reserved credit is back in your balance."
        : "Counter declined.",
    };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : "Could not answer this counteroffer." };
  }
}
