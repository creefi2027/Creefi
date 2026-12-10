import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE, TOKEN_COOKIE } from "@/lib/session";

const PORTALS: Array<{ prefix: string; role: string }> = [
  { prefix: "/client", role: "brand" },
  { prefix: "/creator", role: "creator" },
  { prefix: "/admin", role: "admin" },
];

/**
 * Portal routing (Next 16 "proxy", formerly middleware).
 *
 * This is navigation, not security. Rule 8 puts the real boundary at the API:
 * every protected endpoint re-checks the role on every request, so a forged
 * role cookie gets a signed-out user nothing but a different redirect. What
 * this avoids is rendering a brand dashboard that would only fail once its
 * data calls came back 403.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const role = request.cookies.get(ROLE_COOKIE)?.value;

  const requireLogin = () => {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  };

  /*
   * Chat belongs to whichever two parties are on the thread, not to a role, so
   * it only needs a session here. The API decides participation on every
   * request (Section 6.5) — being signed in gets you nothing on someone else's
   * conversation.
   */
  if (pathname.startsWith("/chat")) {
    return token ? NextResponse.next() : requireLogin();
  }

  const portal = PORTALS.find((p) => pathname.startsWith(p.prefix));
  if (!portal) return NextResponse.next();

  if (!token) return requireLogin();

  if (role !== portal.role) {
    const home =
      role === "brand"
        ? "/client/dashboard"
        : role === "creator"
          ? "/creator/dashboard"
          : role === "admin"
            ? "/admin"
            : "/";
    return NextResponse.redirect(new URL(home, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/client/:path*", "/creator/:path*", "/admin/:path*", "/chat/:path*"],
};
