"use server";

import { revalidatePath } from "next/cache";
import { isThreadType, objectIdFrom } from "@/lib/ids";
import { ApiError, apiDelete, apiPost } from "@/lib/apiServer";

export interface GateState {
  ok?: boolean;
  error?: string;
  message?: string;
}

const refreshCreator = () => {
  revalidatePath("/creator/proposals");
  revalidatePath("/creator/dashboard");
};

function toState(err: unknown, fallback: string): GateState {
  if (err instanceof ApiError) return { error: err.message };
  return { error: fallback };
}

/**
 * Accept a proposal. Unlocks chat; releases contact only if auto-share applies
 * (CLAUDE.md Section 6.4). The API tells us which happened so the confirmation
 * message can be honest about it.
 */
export async function acceptProposalAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  const id = objectIdFrom(formData, "proposalId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };

  try {
    const res = await apiPost<{ autoShared: boolean; sharedFields: string[] }>(
      `/proposals/${id}/accept`,
      {},
    );
    refreshCreator();

    return {
      ok: true,
      message: res.autoShared
        ? `Accepted. Auto-share released your ${res.sharedFields.join(" and ")}.`
        : "Accepted. Chat is open — your contact details stay private until you share them.",
    };
  } catch (err) {
    return toState(err, "Could not accept this proposal.");
  }
}

export async function declineProposalAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  const id = objectIdFrom(formData, "proposalId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };

  try {
    const res = await apiPost<{ creditReleased?: boolean }>(`/proposals/${id}/decline`, {});
    refreshCreator();
    return {
      ok: true,
      message: res.creditReleased
        ? "Declined. Nothing was shared, and the brand's credit was returned to them."
        : "Declined. Nothing was shared.",
    };
  } catch (err) {
    return toState(err, "Could not decline this proposal.");
  }
}

/**
 * Share contact on a thread. `sharedFields` is an explicit list, never a
 * boolean — a creator may hand over a phone without an email (Section 2).
 */
export async function shareContactAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  // Both thread types share through their own creator-only route (Section 5).
  const threadType = String(formData.get("threadType") ?? "proposal");
  if (!isThreadType(threadType)) return { error: "That conversation is not valid." };
  const threadId = objectIdFrom(formData, "proposalId");
  if (!threadId) return { error: "That request is not valid. Refresh and try again." };
  const sharedFields = formData.getAll("sharedFields").map(String);

  if (sharedFields.length === 0) {
    return { error: "Pick at least one detail to share." };
  }

  try {
    const base = threadType === "proposal" ? "/proposals" : "/contact-requests";
    await apiPost(`${base}/${threadId}/share-contact`, { sharedFields });
    refreshCreator();
    revalidatePath(`/chat/${threadType}/${threadId}`);
    return { ok: true, message: `Shared your ${sharedFields.join(" and ")}.` };
  } catch (err) {
    return toState(err, "Could not share your contact details.");
  }
}

/** Withdraws a share already given. The grant flips to revoked; history survives. */
export async function revokeRevealAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  const revealId = objectIdFrom(formData, "revealId");
  if (!revealId) return { error: "That request is not valid. Refresh and try again." };

  try {
    await apiPost(`/reveals/${revealId}/revoke`, {});
    refreshCreator();
    revalidatePath("/chat/[threadType]/[threadId]", "page");
    return { ok: true, message: "Access revoked. They can no longer see your details." };
  } catch (err) {
    return toState(err, "Could not revoke access.");
  }
}

export async function sendMessageAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  const threadType = String(formData.get("threadType") ?? "");
  if (!isThreadType(threadType)) return { error: "That conversation is not valid." };
  const threadId = objectIdFrom(formData, "threadId");
  if (!threadId) return { error: "That request is not valid. Refresh and try again." };
  const text = String(formData.get("text") ?? "").trim();

  if (!text) return { error: "Write something first." };

  try {
    await apiPost(`/chat/${threadType}/${threadId}/messages`, { text });
    revalidatePath(`/chat/${threadType}/${threadId}`);
    return { ok: true };
  } catch (err) {
    return toState(err, "Could not send that message.");
  }
}

export async function withdrawContactRequestAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  const id = objectIdFrom(formData, "requestId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };

  try {
    await apiDelete(`/contact-requests/${id}`);
    refreshCreator();
    revalidatePath("/creator/brands");
    revalidatePath("/creator/messages");
    return { ok: true, message: "Request withdrawn. The chat is closed again." };
  } catch (err) {
    return toState(err, "Could not withdraw the request.");
  }
}

/**
 * Structured counteroffer (ADR-0006). The brand's credit stays locked and the
 * chat stays closed until the brand accepts the counter — so the API insists
 * on real terms (price, deliverables, timing, validity), never a placeholder.
 */
export async function counterofferAction(
  _prev: GateState,
  formData: FormData,
): Promise<GateState> {
  const id = objectIdFrom(formData, "proposalId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };
  const compensationType = String(formData.get("compensationType") ?? "cash");
  const rupees = String(formData.get("cashRupees") ?? "").replace(/[,\s]/g, "");
  const barter = String(formData.get("barterDescription") ?? "").trim();

  const payload: Record<string, unknown> = {
    compensationType,
    deliverables: String(formData.get("deliverables") ?? "").trim(),
    deliveryDays: Number(formData.get("deliveryDays") ?? 0),
    validDays: Number(formData.get("validDays") ?? 0),
    message: String(formData.get("message") ?? "").trim(),
  };
  if (compensationType !== "barter") {
    // Rupees in, integer paise out — never a float on the wire.
    if (!/^\d+$/.test(rupees)) return { error: "Enter the cash amount in whole rupees." };
    payload.cashPaise = Number(rupees) * 100;
  }
  if (compensationType !== "cash") payload.barterDescription = barter;

  try {
    await apiPost(`/proposals/${id}/counteroffer`, payload);
    refreshCreator();
    return { ok: true, message: "Counteroffer sent. Chat opens if the brand accepts your terms." };
  } catch (err) {
    return toState(err, "Could not send the counteroffer.");
  }
}
