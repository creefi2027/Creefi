import "server-only";

import { cookies } from "next/headers";

export const TOKEN_COOKIE = "creefi_token";
export const ROLE_COOKIE = "creefi_role";

export type Role = "brand" | "creator" | "admin";

/**
 * Session storage.
 *
 * The JWT lives in an httpOnly cookie, never in localStorage: a token readable
 * by JavaScript is a token any injected script can take. Only server components
 * and server actions ever see it, and it is attached to API calls server-side.
 *
 * The role is stored alongside it so middleware can route without an API round
 * trip. It is a convenience for redirects only — the API re-checks the role on
 * every request (Rule 8), so tampering with it grants nothing.
 */
export function getToken(): string | undefined {
  return cookies().get(TOKEN_COOKIE)?.value;
}

export function getRole(): Role | undefined {
  return cookies().get(ROLE_COOKIE)?.value as Role | undefined;
}

export function isSignedIn(): boolean {
  return Boolean(getToken());
}

export function setSession(token: string, role: Role): void {
  const secure = process.env.NODE_ENV === "production";
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // matches the API's default 7d token
  };

  cookies().set(TOKEN_COOKIE, token, options);
  cookies().set(ROLE_COOKIE, role, options);
}

export function clearSession(): void {
  cookies().delete(TOKEN_COOKIE);
  cookies().delete(ROLE_COOKIE);
}

/** Where each role lands after signing in. */
export const HOME_FOR_ROLE: Record<Role, string> = {
  brand: "/client/dashboard",
  creator: "/creator/dashboard",
  admin: "/admin",
};
