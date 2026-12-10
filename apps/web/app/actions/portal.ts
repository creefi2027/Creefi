"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { objectIdFrom } from "@/lib/ids";
import { ApiError, apiDelete, apiGet, apiPatch, apiPost, apiUpload } from "@/lib/apiServer";
import { clearSession } from "@/lib/session";
import { OAUTH_STATE_COOKIE } from "@/lib/oauth";

/**
 * Portal completion actions (2026-12-11). Every call goes through the API,
 * which re-checks role and ownership (Rule 8); nothing here is a security
 * boundary, it only shapes input and messages.
 */

export interface FormState {
  ok?: boolean;
  error?: string;
  message?: string;
  /** Field-level messages from the API's 400, keyed by field name. */
  fields?: Record<string, string>;
}

function toState(err: unknown, fallback: string): FormState {
  if (err instanceof ApiError) return { error: err.message };
  return { error: fallback };
}

const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/* ------------------------------------------------------------ brand side ---- */

export async function saveBrandProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const payload = {
    companyName: str(fd, "companyName"),
    city: str(fd, "city"),
    industryCategory: str(fd, "industryCategory"),
    gstNumber: str(fd, "gstNumber").toUpperCase(),
    openToCreatorOutreach: fd.get("openToCreatorOutreach") === "on",
  };
  if (payload.companyName.length < 2) return { error: "Enter your company name." };
  if (payload.gstNumber && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(payload.gstNumber)) {
    return { error: "That GSTIN does not look right — it is 15 characters, e.g. 19AABCU9603R1ZM." };
  }
  try {
    await apiPatch("/brand/profile", payload);
    revalidatePath("/client/settings");
    return {
      ok: true,
      message: payload.openToCreatorOutreach
        ? "Saved. Creators can now find you and start a conversation."
        : "Saved. You are hidden from the creator-side brand list.",
    };
  } catch (err) {
    return toState(err, "Could not save your company details.");
  }
}

export async function declineCreatorRequestAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = objectIdFrom(fd, "requestId");
  if (!id) return { error: "That request is not valid. Refresh and try again." };
  try {
    await apiPost(`/contact-requests/${id}/decline`, {});
    revalidatePath("/client/requests");
    revalidatePath("/client/messages");
    return { ok: true, message: "Declined. The chat is closed and nothing was shared." };
  } catch (err) {
    return toState(err, "Could not decline this request.");
  }
}

/* ---------------------------------------------------------- creator side ---- */

export async function reachOutAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const brandId = objectIdFrom(fd, "brandId");
  const messageText = str(fd, "messageText");
  if (!brandId) return { error: "That brand is not valid. Refresh and try again." };
  if (messageText.length < 20) return { error: "Write at least 20 characters — say what you make and why them." };
  try {
    const res = await apiPost<{ contactRequestId: string }>("/contact-requests", { brandId, messageText });
    revalidatePath("/creator/brands");
    revalidatePath("/creator/messages");
    return {
      ok: true,
      message: "Sent. The chat is open — your phone and email stay private until you choose to share.",
      fields: { threadId: res.contactRequestId },
    };
  } catch (err) {
    return toState(err, "Could not send your message.");
  }
}

export async function uploadKycAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
  if (file.size > 5 * 1024 * 1024) return { error: "Files must be 5 MB or smaller." };
  try {
    await apiUpload("/verification/documents", await file.arrayBuffer(), file.name);
    revalidatePath("/creator/settings");
    return { ok: true, message: `${file.name} uploaded. Only Creefi's review team can open it.` };
  } catch (err) {
    return toState(err, "Could not upload that file.");
  }
}

export async function removeKycAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const key = str(fd, "key");
  if (!/^kyc:[a-f0-9]{24}$/.test(key)) return { error: "That document is not valid." };
  try {
    await apiDelete(`/verification/documents/${key}`);
    revalidatePath("/creator/settings");
    return { ok: true, message: "Removed." };
  } catch (err) {
    return toState(err, "Could not remove that document.");
  }
}

export async function applyVerificationAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const keys = fd.getAll("kycDocs").map(String).filter((k) => /^kyc:[a-f0-9]{24}$/.test(k));
  if (keys.length === 0) return { error: "Upload at least one document first." };
  if (fd.get("consent") !== "on") return { error: "Confirm the documents are yours and may be reviewed." };
  try {
    await apiPost("/verification", { kycDocs: keys });
    revalidatePath("/creator/settings");
    return { ok: true, message: "Application sent. We review in the order received and will update this page." };
  } catch (err) {
    return toState(err, "Could not send your application.");
  }
}

/* --------------------------------------------------- social OAuth start ---- */

/**
 * Start a social connect. A random `state` is set in an httpOnly cookie and
 * sent to the provider; the callback refuses any response whose state does not
 * match (OAuth CSRF). The redirect URI is this app's own callback.
 */
export async function startSocialConnectAction(fd: FormData): Promise<void> {
  const platform = str(fd, "platform");
  if (platform !== "instagram" && platform !== "youtube") redirect("/creator/settings?connect=invalid");

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const redirectUri = `${origin}/creator/connect/callback`;
  const state = crypto.randomBytes(24).toString("base64url");

  let url: string;
  try {
    const qs = new URLSearchParams({ platform, redirectUri, state });
    url = (await apiGet<{ url: string }>(`/social-accounts/authorize-url?${qs}`)).url;
  } catch (err) {
    const reason = err instanceof ApiError && err.status === 503 ? "unavailable" : "failed";
    redirect(`/creator/settings?connect=${reason}&platform=${platform}#social`);
  }

  (await cookies()).set(OAUTH_STATE_COOKIE, `${platform}.${state}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/creator/connect",
    maxAge: 600,
  });
  redirect(url);
}

export async function disconnectSocialAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const platform = str(fd, "platform");
  if (platform !== "instagram" && platform !== "youtube") return { error: "Unknown platform." };
  try {
    const res = await apiDelete<{ tier: string }>(`/social-accounts/${platform}`);
    revalidatePath("/creator/settings");
    revalidatePath("/creator/profile");
    return { ok: true, message: `Disconnected. Your tier is now ${res.tier}, from the accounts still connected.` };
  } catch (err) {
    return toState(err, "Could not disconnect that account.");
  }
}

/* ---------------------------------------------------------------- account -- */

export async function changePasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const currentPassword = String(fd.get("currentPassword") ?? "");
  const newPassword = String(fd.get("newPassword") ?? "");
  const confirm = String(fd.get("confirmPassword") ?? "");
  if (newPassword.length < 10) return { error: "Use at least 10 characters for the new password." };
  if (newPassword !== confirm) return { error: "The two new passwords do not match." };
  try {
    await apiPost("/account/password", { currentPassword, newPassword });
    return { ok: true, message: "Password changed. Use the new one next time you sign in." };
  } catch (err) {
    return toState(err, "Could not change your password.");
  }
}

export async function deleteAccountAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  const confirm = str(fd, "confirm");
  if (confirm !== "DELETE") return { error: "Type DELETE in capitals to confirm." };
  if (!password) return { error: "Enter your password." };
  try {
    await apiDelete("/account", { password, confirm });
  } catch (err) {
    return toState(err, "Could not delete your account.");
  }
  await clearSession();
  redirect("/?account=deleted");
}
