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
export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

export async function getRole(): Promise<Role | undefined> {
  return (await cookies()).get(ROLE_COOKIE)?.value as Role | undefined;
}

export async function isSignedIn(): Promise<boolean> {
  return Boolean(await getToken());
}

export async function setSession(token: string, role: Role): Promise<void> {
  const secure = process.env.NODE_ENV === "production";
  const options = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // matches the API's default 7d token
  };

  const jar = await cookies();
  jar.set(TOKEN_COOKIE, token, options);
  jar.set(ROLE_COOKIE, role, options);
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(TOKEN_COOKIE);
  jar.delete(ROLE_COOKIE);
}

/** Where each role lands after signing in. */
export const HOME_FOR_ROLE: Record<Role, string> = {
  brand: "/client/dashboard",
  creator: "/creator/dashboard",
  admin: "/admin",
};
