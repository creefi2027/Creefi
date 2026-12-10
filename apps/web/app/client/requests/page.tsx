import Link from "next/link";
import { MessagesSquareIcon, UsersRoundIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { DeclineRequestButton } from "@/components/portal/PortalForms";
import { TierBadge } from "@/components/creefi/TierBadge";
import { apiGet } from "@/lib/apiServer";
import { categoryLabel, type Tier } from "@/lib/creatorsData";
import { formatNumber } from "@/lib/utils";

interface CreatorRequest {
  id: string;
  messageText: string;
  createdAt: string;
  creator: {
    id: string;
    displayName: string;
    tier: Tier;
    followerCount: number;
    categories: string[];
    verifiedBadge: boolean;
    city?: string;
  } | null;
}

export default async function CreatorRequestsPage() {
  const [data, profile] = await Promise.all([
    apiGet<{ requests: CreatorRequest[] }>("/contact-requests").catch(() => null),
    apiGet<{ openToCreatorOutreach: boolean }>("/brand/profile").catch(() => null),
  ]);
  const requests = data?.requests ?? [];

  return (
    <PortalShell
      title="Creator requests"
      eyebrow="Brand portal"
      description="Creators who reached out to you. Replying is free — no credit is used — and their contact stays private until they share it."
    >
      <div className="flex flex-col gap-4">
        {profile && !profile.openToCreatorOutreach && (
          <p className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            You are not taking new outreach.{" "}
            <Link href="/client/settings" className="font-semibold text-primary underline-offset-4 hover:underline">
              Turn it on in settings
            </Link>{" "}
            to appear in the brand list creators browse.
          </p>
        )}

        {data === null ? (
          <p className="text-sm text-muted-foreground">Could not load requests. Refresh in a moment.</p>
        ) : requests.length === 0 ? (
          <Card className="fy-card border-0">
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
                <UsersRoundIcon className="size-5" aria-hidden />
              </span>
              <p className="font-semibold">No open requests</p>
              <p className="max-w-sm text-sm text-muted-foreground">When a creator reaches out, it appears here.</p>
            </CardContent>
          </Card>
        ) : (
          requests.map((r) => (
            <Card key={r.id} className="fy-card border-0">
              <CardContent className="flex flex-col gap-3 py-5">
                <div className="flex flex-wrap items-center gap-2">
                  {r.creator && <TierBadge tier={r.creator.tier} />}
                  {r.creator ? (
                    <Link href={`/creators/${r.creator.id}`} className="font-heading text-base font-bold hover:text-primary">
                      {r.creator.displayName}
                    </Link>
                  ) : (
                    <span className="font-heading text-base font-bold">Creator</span>
                  )}
                  {r.creator && (
                    <span className="font-number text-xs text-muted-foreground">{formatNumber(r.creator.followerCount)}</span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {new Date(r.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                  </span>
                </div>
                {r.creator && (
                  <p className="text-xs text-muted-foreground">
                    {r.creator.categories.map(categoryLabel).join(" · ")}
                    {r.creator.city && ` · ${r.creator.city}`}
                  </p>
                )}
                <p className="text-sm leading-relaxed">&ldquo;{r.messageText}&rdquo;</p>
                <div className="flex flex-wrap items-start gap-2">
                  <Button asChild size="lg">
                    <Link href={`/chat/contact-request/${r.id}`}>
                      <MessagesSquareIcon data-icon="inline-start" />
                      Reply in chat
                    </Link>
                  </Button>
                  <DeclineRequestButton requestId={r.id} />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </PortalShell>
  );
}
