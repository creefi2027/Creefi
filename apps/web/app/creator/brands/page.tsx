import Link from "next/link";
import { Building2Icon, MessagesSquareIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PortalShell } from "@/components/layout/PortalShell";
import { ReachOutForm, WithdrawRequestButton } from "@/components/portal/PortalForms";
import { apiGet } from "@/lib/apiServer";
import { getFeatures } from "@/lib/features";

interface BrandRow {
  id: string;
  companyName: string;
  city: string;
  industryCategory: string;
  myRequest: { id: string; status: "open" | "withdrawn" | "declined" } | null;
}

interface MyRequest {
  id: string;
  status: "open" | "withdrawn" | "declined";
  messageText: string;
  updatedAt: string;
  brand: { id: string; companyName: string };
}

export default async function CreatorBrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; city?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const flags = await getFeatures();
  const qs = new URLSearchParams();
  if (sp.q) qs.set("q", sp.q.slice(0, 80));
  if (sp.city) qs.set("city", sp.city.slice(0, 80));
  const page = Math.max(1, Number(sp.page) || 1);
  qs.set("page", String(page));

  const [directory, mine] = flags.creatorOutreach
    ? await Promise.all([
        apiGet<{ brands: BrandRow[]; total: number; limit: number }>(`/brands?${qs}`).catch(() => null),
        apiGet<{ requests: MyRequest[] }>("/contact-requests/mine").catch(() => null),
      ])
    : [null, null];

  const open = mine?.requests.filter((r) => r.status === "open") ?? [];
  const pages = directory ? Math.max(1, Math.ceil(directory.total / directory.limit)) : 1;

  return (
    <PortalShell
      title="Brands"
      eyebrow="Creator portal"
      description="Brands that welcome creators reaching out. Starting a chat is free for you and shares nothing — you decide if and when to share contact."
    >
      {!flags.creatorOutreach ? (
        <p className="text-sm text-muted-foreground">Reaching out to brands is not available right now.</p>
      ) : (
        <div className="flex flex-col gap-8">
          {open.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="font-heading text-lg font-bold">Your open conversations</h2>
              {open.map((r) => (
                <Card key={r.id} className="fy-card border-0">
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-semibold">{r.brand.companyName}</span>
                      <span className="truncate text-sm text-muted-foreground">&ldquo;{r.messageText}&rdquo;</span>
                    </div>
                    <div className="flex flex-wrap items-start gap-2">
                      <Button asChild variant="outline" size="lg">
                        <Link href={`/chat/contact-request/${r.id}`}>
                          <MessagesSquareIcon data-icon="inline-start" />
                          Open chat
                        </Link>
                      </Button>
                      <WithdrawRequestButton requestId={r.id} />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </section>
          )}

          <section className="flex flex-col gap-4">
            <form className="flex flex-wrap items-end gap-3" role="search">
              <div className="flex min-w-56 flex-1 flex-col gap-1.5">
                <label htmlFor="q" className="text-sm font-medium">Company</label>
                <Input id="q" name="q" defaultValue={sp.q ?? ""} placeholder="Search by name" />
              </div>
              <div className="flex min-w-44 flex-col gap-1.5">
                <label htmlFor="city" className="text-sm font-medium">City</label>
                <Input id="city" name="city" defaultValue={sp.city ?? ""} placeholder="e.g. Kolkata" />
              </div>
              <Button type="submit" size="lg">
                <SearchIcon data-icon="inline-start" />
                Search
              </Button>
            </form>

            {directory === null ? (
              <p className="text-sm text-muted-foreground">Could not load brands. Refresh in a moment.</p>
            ) : directory.brands.length === 0 ? (
              <Card className="fy-card border-0">
                <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
                  <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
                    <Building2Icon className="size-5" aria-hidden />
                  </span>
                  <p className="font-semibold">No brands match yet</p>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Brands appear here once they choose to welcome creator outreach. Keep your profile sharp — brands
                    also find you in the directory.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {directory.brands.map((b) => (
                  <li key={b.id}>
                    <Card className="fy-card h-full border-0">
                      <CardContent className="flex h-full flex-col gap-3 py-5">
                        <div className="flex items-center gap-3">
                          <span className="grid size-11 place-items-center rounded-xl bg-[#EAF3FF] text-[#005BD6]">
                            <Building2Icon className="size-5" aria-hidden />
                          </span>
                          <div className="flex flex-col">
                            <span className="font-heading text-base font-bold">{b.companyName}</span>
                            <span className="text-sm text-muted-foreground">
                              {b.industryCategory} · {b.city}
                            </span>
                          </div>
                        </div>
                        <div className="mt-auto">
                          {b.myRequest?.status === "open" ? (
                            <Button asChild variant="outline" size="lg">
                              <Link href={`/chat/contact-request/${b.myRequest.id}`}>
                                <MessagesSquareIcon data-icon="inline-start" />
                                Open chat
                              </Link>
                            </Button>
                          ) : b.myRequest?.status === "declined" ? (
                            <p className="text-sm text-muted-foreground">This brand passed on your earlier note.</p>
                          ) : (
                            <ReachOutForm brandId={b.id} brandName={b.companyName} />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            )}

            {pages > 1 && (
              <nav className="flex items-center justify-center gap-3" aria-label="Pages">
                {page > 1 && (
                  <Button asChild variant="outline">
                    <Link href={`/creator/brands?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(page - 1) })}`}>Previous</Link>
                  </Button>
                )}
                <span className="font-number text-sm text-muted-foreground">
                  {page} / {pages}
                </span>
                {page < pages && (
                  <Button asChild variant="outline">
                    <Link href={`/creator/brands?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(page + 1) })}`}>Next</Link>
                  </Button>
                )}
              </nav>
            )}
          </section>
        </div>
      )}
    </PortalShell>
  );
}
