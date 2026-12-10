import "server-only";

import { ApiError } from "./api";
import { getToken } from "./session";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

/**
 * Authenticated API calls, server-side only.
 *
 * The bearer token is read from the httpOnly cookie here and never crosses into
 * the browser. Responses are not cached: a wallet balance or proposal list is
 * per-user data, and a shared cache entry would be a cross-account leak.
 */
async function authed<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();

  const res = await fetch(`${BASE}/api${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.error?.message ?? `Request failed (${res.status})`,
      body?.error?.code,
    );
  }

  return body as T;
}

export const apiGet = <T>(path: string) => authed<T>(path);

export const apiPost = <T>(path: string, payload: unknown, headers: Record<string, string> = {}) =>
  authed<T>(path, { method: "POST", body: JSON.stringify(payload), headers });

export const apiPatch = <T>(path: string, payload: unknown) =>
  authed<T>(path, { method: "PATCH", body: JSON.stringify(payload) });

export const apiDelete = <T>(path: string, payload?: unknown) =>
  authed<T>(path, { method: "DELETE", ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });

/** Raw-body upload (KYC documents). The API sniffs the bytes itself. */
export const apiUpload = <T>(path: string, body: ArrayBuffer, fileName: string) =>
  authed<T>(path, {
    method: "POST",
    body: new Uint8Array(body),
    headers: { "Content-Type": "application/octet-stream", "X-File-Name": encodeURIComponent(fileName) },
  });

/**
 * An authenticated fetch whose Response is handed back as-is — for streaming a
 * download (data export, an admin viewing a KYC file) through a route handler
 * without the token ever reaching the browser.
 */
export async function apiFetchRaw(path: string): Promise<Response> {
  const token = await getToken();
  return fetch(`${BASE}/api${path}`, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

export { ApiError };
