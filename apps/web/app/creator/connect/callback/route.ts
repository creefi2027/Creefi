import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ApiError, apiPost } from "@/lib/apiServer";
import { OAUTH_STATE_COOKIE } from "@/lib/oauth";

/**
 * OAuth callback for Instagram / YouTube (PRD 7.3). The provider returns
 * `code` and `state`; the state must equal the one set in the httpOnly cookie
 * when the flow started, or the response is refused (CSRF). The code goes to
 * the API, which reads the follower count server-side and re-derives the tier
 * (Rule 12) — the browser never supplies a number.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (q: string) => NextResponse.redirect(new URL(`/creator/settings?${q}#social`, url.origin));

  const jar = await cookies();
  const stored = jar.get(OAUTH_STATE_COOKIE)?.value ?? "";
  jar.delete({ name: OAUTH_STATE_COOKIE, path: "/creator/connect" });

  const [platform, expected] = stored.split(".");
  const state = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code") ?? "";

  if (url.searchParams.get("error")) return back(`connect=cancelled&platform=${platform ?? ""}`);
  if (!platform || !expected || state !== expected || !code) return back("connect=expired");

  try {
    const res = await apiPost<{ tier: string; tierChanged: boolean }>("/social-accounts/connect", {
      platform,
      code,
      redirectUri: `${url.origin}/creator/connect/callback`,
    });
    revalidatePath("/creator/settings");
    revalidatePath("/creator/profile");
    return back(`connected=${platform}&tier=${res.tier}`);
  } catch (err) {
    const reason = err instanceof ApiError && err.status === 502 ? "provider" : "failed";
    return back(`connect=${reason}&platform=${platform}`);
  }
}
