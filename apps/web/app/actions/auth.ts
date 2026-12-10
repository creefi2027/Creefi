"use server";

import { redirect } from "next/navigation";
import { clearSession, setSession, HOME_FOR_ROLE, type Role } from "@/lib/session";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export interface AuthState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

interface AuthResponse {
  token?: string;
  user?: { id: string; role: Role; email: string };
  error?: { message?: string; details?: Array<{ field: string; message: string }> };
}

async function post(path: string, payload: unknown): Promise<{ res: Response; body: AuthResponse }> {
  const res = await fetch(`${BASE}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as AuthResponse;
  return { res, body };
}

function toFieldErrors(body: AuthResponse): Record<string, string> | undefined {
  if (!body.error?.details) return undefined;
  return Object.fromEntries(body.error.details.map((d) => [d.field, d.message]));
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Enter your email and password." };

  const { res, body } = await post("/auth/login", { email, password });

  if (!res.ok || !body.token || !body.user) {
    return {
      error: body.error?.message ?? "Could not sign you in.",
      fieldErrors: toFieldErrors(body),
    };
  }

  await setSession(body.token, body.user.role);
  // redirect() throws to unwind, so it must sit outside the try/catch above.
  redirect(HOME_FOR_ROLE[body.user.role]);
}

export async function signupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const role = String(formData.get("role") ?? "creator") as "brand" | "creator";

  // DPDP Act 2023: the API rejects a signup without consent, so this is a
  // courtesy check that produces a better message — not the enforcement point.
  if (formData.get("consent") !== "on") {
    return { error: "Please agree to the matchmaking consent to continue." };
  }

  const shared = {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    consentToMatchmaking: true as const,
  };

  const payload =
    role === "creator"
      ? { ...shared, role, displayName: String(formData.get("displayName") ?? "").trim() }
      : {
          ...shared,
          role,
          companyName: String(formData.get("companyName") ?? "").trim(),
          city: String(formData.get("city") ?? "").trim(),
          industryCategory: String(formData.get("industryCategory") ?? "").trim(),
        };

  const { res, body } = await post("/auth/signup", payload);

  if (!res.ok || !body.token || !body.user) {
    return {
      error: body.error?.message ?? "Could not create your account.",
      fieldErrors: toFieldErrors(body),
    };
  }

  await setSession(body.token, body.user.role);
  redirect(HOME_FOR_ROLE[body.user.role]);
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
