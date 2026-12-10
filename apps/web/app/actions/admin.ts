"use server";

import { revalidatePath } from "next/cache";
import { objectIdFrom } from "@/lib/ids";
import { ApiError, apiPatch, apiPost } from "@/lib/apiServer";

export interface AdminState {
  ok?: boolean;
  error?: string;
  message?: string;
}

const refresh = () => revalidatePath("/admin");

function toState(err: unknown, fallback: string): AdminState {
  return { error: err instanceof ApiError ? err.message : fallback };
}

export async function decideVerificationAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const id = objectIdFrom(formData, "requestId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };
  const approve = formData.get("decision") === "approve";
  const note = String(formData.get("note") ?? "").trim();
  const scoreRaw = String(formData.get("engagementAuditScore") ?? "").trim();

  try {
    await apiPost(`/admin/verification/${id}/${approve ? "approve" : "reject"}`, {
      ...(note ? { note } : {}),
      ...(scoreRaw ? { engagementAuditScore: Number(scoreRaw) } : {}),
    });
    refresh();
    return {
      ok: true,
      message: approve ? "Approved — badge granted." : "Rejected. No badge granted.",
    };
  } catch (err) {
    return toState(err, "Could not record that decision.");
  }
}

export async function resolveDisputeAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const dealId = objectIdFrom(formData, "dealId");
  if (!dealId) return { error: "That request is not valid. Refresh and try again." };
  const outcome = String(formData.get("outcome") ?? "");
  const note = String(formData.get("note") ?? "").trim();

  // The API demands a reason too; catching it here gives a better message.
  if (note.length < 5) return { error: "Record why you decided this before resolving." };

  try {
    await apiPost(`/admin/disputes/${dealId}/resolve`, { outcome, note });
    refresh();
    return { ok: true, message: `Dispute resolved — funds ${outcome}d.` };
  } catch (err) {
    return toState(err, "Could not resolve that dispute.");
  }
}

/** Boost weights. Ranking reads these live, so a save changes search immediately. */
export async function updateBoostConfigAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const tierWeights: Record<string, number> = {};
  for (const tier of ["nano", "micro", "mid", "macro", "mega"]) {
    const raw = String(formData.get(`tier_${tier}`) ?? "").trim();
    if (raw) tierWeights[tier] = Number(raw);
  }

  const body: Record<string, unknown> = { tierWeights };
  for (const key of ["engagementWeight", "responseWeight", "dealRateWeight"]) {
    const raw = String(formData.get(key) ?? "").trim();
    if (raw) body[key] = Number(raw);
  }

  try {
    await apiPatch("/admin/boost-config", body);
    refresh();
    revalidatePath("/directory");
    return { ok: true, message: "Weights saved. Search reordered immediately." };
  } catch (err) {
    return toState(err, "Could not save the boost weights.");
  }
}

/**
 * Pricing. Amounts are entered in rupees and converted to integer paise here —
 * the API rejects a fractional paise value outright (Section 6.7).
 */
export async function updatePricingAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const body: Record<string, unknown> = {};

  const escrowRupees = String(formData.get("escrowFeeRupees") ?? "").trim();
  if (escrowRupees) {
    const paise = Math.round(Number(escrowRupees) * 100);
    if (!Number.isFinite(paise)) return { error: "Escrow fee must be a number." };
    body.escrowFeePaise = paise;
  }

  const gst = String(formData.get("gstRatePercent") ?? "").trim();
  if (gst) body.gstRatePercent = Number(gst);

  const packs: Array<{ id: string; name: string; credits: number; pricePaise: number }> = [];
  for (const id of ["starter", "growth", "scale"]) {
    const price = String(formData.get(`pack_${id}_rupees`) ?? "").trim();
    const credits = String(formData.get(`pack_${id}_credits`) ?? "").trim();
    const name = String(formData.get(`pack_${id}_name`) ?? "").trim();
    if (price && credits && name) {
      packs.push({
        id,
        name,
        credits: Number(credits),
        pricePaise: Math.round(Number(price) * 100),
      });
    }
  }
  if (packs.length > 0) body.creditPacks = packs;

  if (Object.keys(body).length === 0) return { error: "Nothing to change." };

  try {
    await apiPatch("/admin/pricing", body);
    refresh();
    revalidatePath("/client/credits");
    return { ok: true, message: "Pricing saved. New checkouts use it from now." };
  } catch (err) {
    return toState(err, "Could not save pricing.");
  }
}
