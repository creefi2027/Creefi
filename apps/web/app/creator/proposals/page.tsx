import Link from "next/link";
import { InboxIcon, ShareIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { StatusBadge, PROPOSAL_LABELS, PROPOSAL_TONES } from "@/components/creefi/StatusBadge";
import { CounterofferCard, type CounterofferView } from "@/components/proposals/CounterofferCard";
import { getFeatures } from "@/lib/features";
import { RespondActions, ShareActions } from "@/components/creator/InboxActions";
import { ApiError, apiGet } from "@/lib/apiServer";

interface InboxItem {
  id: string;
  brand: { id: string; companyName: string; city: string; industryCategory: string };
  briefText: string;
  status: "sent" | "countered" | "accepted" | "declined" | "expired" | "withdrawn" | "cancelled";
  expiresAt?: string;
  counteroffer?: CounterofferView;
  createdAt: string;
  contactShared: boolean;
  sharedFields: string[];
  revealId?: string;
}

interface Inbox {
  proposals: InboxItem[];
  total: number;
}

const FILTERS = [
  { value: "", label: "All" },
  { value: "sent", label: "New" },
  { value: "countered", label: "Countered" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
  { value: "expired", label: "Expired" },
];

const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });

export default async function CreatorProposalsPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const searchParams = await searchParamsPromise;
  // Allowlisted: the value goes into an API query string.
  const status = FILTERS.some((f) => f.value === searchParams.status) ? (searchParams.status ?? "") : "";

  const flags = await getFeatures();
  let inbox: Inbox | null = null;
  let error: string | null = null;

  try {
    inbox = await apiGet<Inbox>(`/proposals/inbox${status ? `?status=${status}` : ""}`);
  } catch (err) {
    error = err instanceof ApiError ? err.message : "Could not load your inbox.";
  }

  return (
    <PortalShell
      title="Proposal inbox"
      description="Briefs from brands. Replying costs you nothing, and declining is free."
    >
      <div className="flex flex-col gap-6">
        <Alert>
          <ShareIcon />
          <AlertTitle>You decide what gets shared</AlertTitle>
          <AlertDescription>
            Accepting opens a chat. Your phone and email only move when you share them, you can
            share one without the other, and you can take access back afterwards.
          </AlertDescription>
        </Alert>

        <nav className="flex flex-wrap gap-2" aria-label="Filter by status">
          {FILTERS.map((item) => (
            <Button
              key={item.value || "all"}
              variant={status === item.value ? "default" : "outline"}
              size="lg"
              asChild
            >
              <Link
                href={item.value ? `/creator/proposals?status=${item.value}` : "/creator/proposals"}
              >
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Inbox unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {inbox && inbox.proposals.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
              <InboxIcon className="size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm text-muted-foreground">
                Nothing here yet. Brands find you through the directory — a complete profile with a
                connected account gets seen more.
              </p>
              <Button variant="outline" size="lg" asChild>
                <Link href="/creator/profile">Complete your profile</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {inbox && inbox.proposals.length > 0 && (
          <div className="flex flex-col gap-4">
            {inbox.proposals.map((row) => (
              <Card key={row.id} className="fy-card border-0">
                <CardContent className="flex flex-col gap-4 py-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-base font-bold text-foreground">
                      {row.brand.companyName}
                    </span>
                    {row.brand.city && (
                      <span className="text-sm text-muted-foreground">· {row.brand.city}</span>
                    )}
                    <StatusBadge tone={PROPOSAL_TONES[row.status]}>
                      {PROPOSAL_LABELS[row.status] ?? row.status}
                    </StatusBadge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {when(row.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    &ldquo;{row.briefText}&rdquo;
                  </p>

                  {row.status === "sent" && (
                    <RespondActions
                      proposalId={row.id}
                      allowCounter={flags.protectedCredits}
                      autoShare={flags.autoShare}
                      {...(row.expiresAt ? { expiresAt: row.expiresAt } : {})}
                    />
                  )}

                  {row.counteroffer && <CounterofferCard offer={row.counteroffer} />}

                  {row.status === "countered" && (
                    <p className="text-xs text-muted-foreground">
                      Your counter is with the brand. Chat opens if they accept your terms; if they
                      decline or it lapses, the request simply closes. Nothing is shared either way.
                    </p>
                  )}

                  {row.status === "accepted" && (
                    <ShareActions
                      proposalId={row.id}
                      threadType="proposal"
                      contactShared={row.contactShared}
                      sharedFields={row.sharedFields}
                      {...(row.revealId ? { revealId: row.revealId } : {})}
                    />
                  )}

                  {row.status === "declined" && (
                    <p className="text-xs text-muted-foreground">
                      {row.counteroffer?.decision === "declined"
                        ? "The brand passed on your counter. Nothing was shared."
                        : "You declined this one. Nothing was shared, and the brand cannot message you."}
                    </p>
                  )}
                  {(row.status === "expired" || row.status === "withdrawn" || row.status === "cancelled") && (
                    <p className="text-xs text-muted-foreground">
                      {row.status === "expired"
                        ? row.counteroffer
                          ? "Your counter lapsed before the brand answered. Nothing was shared."
                          : "This request lapsed without a reply. Nothing was shared."
                        : "The brand withdrew this request. Nothing was shared."}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
