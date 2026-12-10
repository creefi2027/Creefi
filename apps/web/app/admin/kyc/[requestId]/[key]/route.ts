import { NextResponse } from "next/server";
import { apiFetchRaw } from "@/lib/apiServer";

/**
 * Streams one KYC document to a signed-in admin. The API checks the role, that
 * the document belongs to this application, and writes the audit entry before
 * a single byte is sent.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ requestId: string; key: string }> }) {
  const { requestId, key } = await params;
  const decoded = decodeURIComponent(key);
  if (!/^[a-f0-9]{24}$/.test(requestId) || !/^kyc:[a-f0-9]{24}$/.test(decoded)) {
    return new NextResponse("Not found", { status: 404 });
  }
  const res = await apiFetchRaw(`/admin/verification/${requestId}/documents/${decoded}`);
  if (!res.ok) return new NextResponse("Not available", { status: res.status });
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": res.headers.get("content-disposition") ?? "inline",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
