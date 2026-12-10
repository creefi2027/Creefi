/**
 * Ids that server actions interpolate into API paths. Anything that is not a
 * 24-hex ObjectId is rejected before a request is built, so a crafted form
 * value cannot steer the user's bearer token to a different API endpoint
 * (security review, 2026-12-10).
 */
const OBJECT_ID = /^[0-9a-f]{24}$/i;

export function objectIdFrom(formData: FormData, name: string): string | null {
  const raw = String(formData.get(name) ?? "");
  return OBJECT_ID.test(raw) ? encodeURIComponent(raw) : null;
}

export const THREAD_TYPES = ["proposal", "contact-request"] as const;
export type ThreadType = (typeof THREAD_TYPES)[number];
export const isThreadType = (v: string): v is ThreadType =>
  (THREAD_TYPES as readonly string[]).includes(v);
