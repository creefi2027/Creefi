"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiPatch } from "@/lib/apiServer";
import { MAX_CATEGORIES } from "@/lib/creatorsData";

export interface ProfileState {
  ok?: boolean;
  error?: string;
}

/**
 * Save the creator profile — PATCH /api/profile.
 *
 * Note what is not sent: tier, followerCount, verifiedBadge. Those are derived
 * or admin-controlled, and the API's schema is `.strict()`, so including them
 * would be a 400 rather than a silent no-op (Rule 12).
 */
export async function saveCreatorProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const categories = formData.getAll("categories").map(String);

  if (categories.length > MAX_CATEGORIES) {
    return { error: `Pick at most ${MAX_CATEGORIES} categories.` };
  }

  try {
    await apiPatch("/profile", {
      displayName: String(formData.get("displayName") ?? "").trim(),
      bio: String(formData.get("bio") ?? "").trim(),
      city: String(formData.get("city") ?? "").trim(),
      categories,
      barterOpen: formData.get("barterOpen") === "on",
      autoShareContact: formData.get("autoShareContact") === "on",
    });

    revalidatePath("/creator/profile");
    revalidatePath("/creator/dashboard");
    return { ok: true };
  } catch (err) {
    if (err instanceof ApiError) {
      // 403 here is the Section 2 tier rule: only nano and micro may auto-share.
      return { error: err.message };
    }
    return { error: "Could not save your profile. Please try again." };
  }
}

/**
 * Save the creator's private contact details — PATCH /api/profile/contact.
 *
 * These are the values a creator later chooses to share, field by field, on a
 * thread (CLAUDE.md Section 2). An emptied input sends null, which clears it.
 */
export async function saveContactDetailsAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();

  try {
    await apiPatch("/profile/contact", { phone: phone || null, email: email || null });
    revalidatePath("/creator/profile");
    return { ok: true };
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    return { error: "Could not save your contact details. Please try again." };
  }
}
