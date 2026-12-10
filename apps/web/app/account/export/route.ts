import { NextResponse } from "next/server";
import { apiFetchRaw } from "@/lib/apiServer";
import { getToken } from "@/lib/session";

/**
 * DPDP data export as a file download. The API builds the document; this
 * handler only streams it so the bearer token never reaches the browser.
 */
export async function GET(request: Request) {
  if (!(await getToken())) return NextResponse.redirect(new URL("/login?next=/", request.url));
  const res = await apiFetchRaw("/account/export");
  if (!res.ok) return new NextResponse("Export failed. Please try again.", { status: res.status });
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition":
        res.headers.get("content-disposition") ?? 'attachment; filename="creefi-export.json"',
      "Cache-Control": "no-store",
    },
  });
}
