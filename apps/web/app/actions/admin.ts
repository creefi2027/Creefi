"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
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

/** "1,499.50" → 149950. Whole rupees and up to two decimals; no float maths. */
function toPaise(input: string): number | null {
  const clean = input.replace(/[,\s₹]/g, "");
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(clean);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

const MAX_PACKS = 10;

/**
 * Pricing — the platform owner's live catalogue (founder decision Q6).
 * Amounts are entered in rupees and converted to integer paise here; the API
 * rejects a fractional paise value outright (Section 6.7). The pack list is
 * sent whole, so a row removed in the editor is a pack retired from sale.
 */
export async function updatePricingAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const body: Record<string, unknown> = {};

  const escrowRupees = String(formData.get("escrowFeeRupees") ?? "").trim();
  if (escrowRupees) {
    const paise = toPaise(escrowRupees);
    if (paise === null) return { error: "Escrow fee must be an amount in rupees, e.g. 99 or 99.50." };
    body.escrowFeePaise = paise;
  }

  const gst = String(formData.get("gstRatePercent") ?? "").trim();
  if (gst) {
    const rate = Number(gst);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) return { error: "GST must be between 0 and 100." };
    body.gstRatePercent = rate;
  }

  const count = Math.min(Number(formData.get("packCount") ?? 0) || 0, MAX_PACKS);
  const popular = String(formData.get("popularPack") ?? "");
  const packs: Array<{ id: string; name: string; credits: number; pricePaise: number; popular?: boolean }> = [];
  for (let i = 0; i < count; i += 1) {
    const id = String(formData.get(`pack_${i}_id`) ?? "").trim().toLowerCase();
    const name = String(formData.get(`pack_${i}_name`) ?? "").trim();
    const credits = Number(formData.get(`pack_${i}_credits`) ?? 0);
    const price = toPaise(String(formData.get(`pack_${i}_rupees`) ?? ""));
    if (!id && !name) continue; // an empty new row is ignored, not an error
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id)) {
      return { error: `Pack ${i + 1}: the id may use lowercase letters, digits and dashes only.` };
    }
    if (!name) return { error: `Pack ${i + 1}: give it a name.` };
    if (!Number.isInteger(credits) || credits < 1) return { error: `Pack ${i + 1}: credits must be a whole number.` };
    if (price === null || price < 100) return { error: `Pack ${i + 1}: enter a price of at least ₹1.` };
    packs.push({ id, name, credits, pricePaise: price, ...(popular === id ? { popular: true } : {}) });
  }
  if (count > 0) {
    if (packs.length === 0) return { error: "Keep at least one credit pack on sale." };
    if (new Set(packs.map((p) => p.id)).size !== packs.length) return { error: "Two packs share an id." };
    body.creditPacks = packs;
  }

  const plans: Array<{ plan: string; monthlyCredits: number; monthlyPricePaise: number }> = [];
  for (const plan of ["starter", "growth", "scale"]) {
    const credits = String(formData.get(`plan_${plan}_credits`) ?? "").trim();
    const price = String(formData.get(`plan_${plan}_rupees`) ?? "").trim();
    if (!credits && !price) continue;
    const paise = toPaise(price);
    if (!/^\d+$/.test(credits) || paise === null) {
      return { error: `The ${plan} plan needs whole monthly credits and a price in rupees.` };
    }
    plans.push({ plan, monthlyCredits: Number(credits), monthlyPricePaise: paise });
  }
  if (plans.length > 0) body.plans = plans;

  if (Object.keys(body).length === 0) return { error: "Nothing to change." };

  try {
    await apiPatch("/admin/pricing", body);
    refresh();
    revalidatePath("/client/credits");
    revalidatePath("/pricing");
    return { ok: true, message: "Pricing saved. The pricing page and the next checkout use it now." };
  } catch (err) {
    return toState(err, "Could not save pricing.");
  }
}

/** Proposal send limit (Section 6.6). Applies from the next send, for every brand. */
export async function updateRateLimitsAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const max = Number(formData.get("proposalMaxPerWindow"));
  const minutes = Number(formData.get("proposalWindowMinutes"));
  if (!Number.isInteger(max) || !Number.isInteger(minutes)) {
    return { error: "Enter whole numbers for both values." };
  }

  try {
    await apiPatch("/admin/rate-limits", {
      proposalMaxPerWindow: max,
      proposalWindowMinutes: minutes,
    });
    refresh();
    return { ok: true, message: "Limit saved. It applies from the next proposal any brand sends." };
  } catch (err) {
    return toState(err, "Could not save the limit.");
  }
}

export interface ResetLinkState extends AdminState {
  link?: string;
  expiresAt?: string;
}

/**
 * Issue a single-use reset link for a locked-out user. The link is shown once,
 * to the admin, to hand over through a channel already verified with the user.
 * It is built on this site's own origin, never one taken from the request body.
 */
export async function issueResetLinkAction(
  _prev: ResetLinkState,
  formData: FormData,
): Promise<ResetLinkState> {
  const userId = objectIdFrom(formData, "userId");
  if (!userId) return { error: "That account is not valid. Refresh and try again." };

  try {
    const res = await apiPost<{ token: string; expiresAt: string }>(
      `/admin/accounts/${userId}/reset-link`,
      {},
    );
    refresh();
    const origin = await siteOrigin();
    return {
      ok: true,
      link: `${origin}/reset-password#${res.token}`,
      expiresAt: res.expiresAt,
    };
  } catch (err) {
    return toState(err, "Could not create a reset link.");
  }
}

export async function setSuspendedAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const userId = objectIdFrom(formData, "userId");
  if (!userId) return { error: "That account is not valid. Refresh and try again." };
  const suspend = formData.get("suspend") === "true";
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) return { error: "Give a short reason — it goes in the audit log." };

  try {
    await apiPost(`/admin/accounts/${userId}/${suspend ? "suspend" : "reactivate"}`, { reason });
    refresh();
    return {
      ok: true,
      message: suspend ? "Account suspended. Their sessions have ended." : "Account reactivated.",
    };
  } catch (err) {
    return toState(err, "Could not change that account.");
  }
}

async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3300";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
