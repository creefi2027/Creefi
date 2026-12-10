import Link from "next/link";
import { InboxIcon, MessagesSquareIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PortalShell } from "@/components/layout/PortalShell";
import { GatedContactCard } from "@/components/creators/GatedContactCard";
import { StatusBadge, PROPOSAL_LABELS, PROPOSAL_TONES } from "@/components/creefi/StatusBadge";
import { CounterofferCard, type CounterofferView } from "@/components/proposals/CounterofferCard";
import { WithdrawButton } from "@/components/proposals/WithdrawButton";
import { CounterDecision } from "@/components/proposals/CounterDecision";
import { getFeatures } from "@/lib/features";
import { TierBadge } from "@/components/creefi/TierBadge";
import { ApiError, apiGet } from "@/lib/apiServer";
import { categoryLabel, type Tier } from "@/lib/creatorsData";
import { formatNumber } from "@/lib/utils";

interface BrandProposal {
  id: string;
  creator: {
    id: string;
    displayName: string;
    tier: Tier;
    followerCount: number;
    categories: string[];
    verifiedBadge: boolean;
    city?: string;
  };
  briefText: string;
  status: "sent" | "countered" | "accepted" | "declined" | "expired" | "withdrawn" | "cancelled";
  creditSpent: number;
  chargePath: "spend" | "reserve" | "free";
  expiresAt?: string;
  counteroffer?: CounterofferView;
  createdAt: string;
  contact: { phone?: string; email?: string; handle?: string } | null;
}

interface BrandProposalList {
  proposals: BrandProposal[];
  total: number;
  page: number;
  totalPages: number;
}

const STATUSES = [
  { value: "", label: "All" },
  { value: "sent", label: "Awaiting reply" },
  { value: "countered", label: "Counteroffers" },
  { value: "accepted", label: "Connected" },
  { value: "declined", label: "Declined" },
  { value: "expired", label: "Expired" },
  { value: "withdrawn", label: "Withdrawn" },
];

/** What happened to the credit, in plain words (V2: "returned" ≠ cash refund). */
function creditNote(row: BrandProposal): string {
  if (row.chargePath === "free") return "Free — you are already connected with this creator.";
  if (row.chargePath === "spend") return "1 credit spent on send.";
  if (row.status === "sent") return "1 credit locked. Used only if the creator accepts.";
  if (row.status === "countered") return "1 credit still locked. Used only if you accept the counter.";
  if (row.status === "accepted") return "1 credit used — you are connected.";
  return "Reserved credit returned to your balance.";
}

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });

export default async function ClientProposalsPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const searchParams = await searchParamsPromise;
  // Allowlisted: the value goes into an API query string.
  const status = STATUSES.some((f) => f.value === searchParams.status) ? (searchParams.status ?? "") : "";

  const flags = await getFeatures();
  let data: BrandProposalList | null = null;
  let error: string | null = null;

  try {
    data = await apiGet<BrandProposalList>(`/proposals${status ? `?status=${status}` : ""}`);
  } catch (err) {
    error = err instanceof ApiError ? err.message : "Could not load your proposals.";
  }

  return (
    <PortalShell
      title="Your proposals"
      description="Every proposal you have sent, and where each one stands."
      action={{ href: "/directory", label: "Send another" }}
    >
      <div className="flex flex-col gap-6">
        <nav className="flex flex-wrap gap-2" aria-label="Filter by status">
          {STATUSES.map((item) => (
            <Button
              key={item.value || "all"}
              variant={status === item.value ? "default" : "outline"}
              size="lg"
              asChild
            >
              <Link href={item.value ? `/client/proposals?status=${item.value}` : "/client/proposals"}>
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Proposals unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {data && data.proposals.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-muted">
                <InboxIcon className="size-6 text-muted-foreground" aria-hidden />
              </span>
              <div className="flex flex-col gap-1.5">
                <p className="font-heading text-base font-bold">Nothing here yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Find a creator whose audience fits, and send them a brief.
                </p>
              </div>
              <Button size="lg" asChild>
                <Link href="/directory">Browse creators</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {data && data.proposals.length > 0 && (
          <div className="flex flex-col gap-5">
            {data.proposals.map((row) => (
              <Card key={row.id} className="fy-card border-0">
                <CardContent className="grid gap-5 py-6 lg:grid-cols-[1fr_340px]">
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <TierBadge tier={row.creator.tier} />
                      <Link
                        href={`/creators/${row.creator.id}`}
                        className="font-heading text-base font-bold text-foreground hover:text-primary"
                      >
                        {row.creator.displayName}
                      </Link>
                      <span className="font-number text-xs text-muted-foreground">
                        {formatNumber(row.creator.followerCount)}
                      </span>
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

                    <p className="text-xs text-muted-foreground">
                      {row.creator.categories.map(categoryLabel).join(" · ")}
                      {row.creator.city && ` · ${row.creator.city}`}
                    </p>

                    <p className="font-number text-xs text-foreground">{creditNote(row)}</p>
                    {row.status === "sent" && row.expiresAt && (
                      <p className="text-xs text-muted-foreground">
                        Lapses on{" "}
                        {new Date(row.expiresAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}{" "}
                        if there is no reply.
                      </p>
                    )}

                    {row.counteroffer && <CounterofferCard offer={row.counteroffer} />}

                    {row.status === "countered" && (
                      <CounterDecision proposalId={row.id} validUntil={row.expiresAt} />
                    )}

                    {row.status === "sent" && flags.protectedCredits && (
                      <WithdrawButton proposalId={row.id} />
                    )}

                    {row.status === "accepted" && (
                      <Button variant="outline" size="lg" asChild className="w-fit">
                        <Link href={`/chat/proposal/${row.id}`}>
                          <MessagesSquareIcon data-icon="inline-start" />
                          Open chat
                        </Link>
                      </Button>
                    )}
                  </div>

                  {/*
                   * contact arrives from the API already resolved against a
                   * granted ContactReveal for this exact brand. It is null
                   * unless the creator chose to share, and it goes back to null
                   * the moment they revoke — this page has no say in it.
                   */}
                  {row.status === "accepted" ? (
                    <GatedContactCard creatorName={row.creator.displayName} contact={row.contact} />
                  ) : (
                    <div className="flex items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center text-sm text-muted-foreground">
                      {row.status === "sent"
                        ? "Chat and contact stay closed until the creator accepts."
                        : row.status === "countered"
                          ? "The creator proposed new terms. Chat opens if you accept them."
                        : row.chargePath === "spend"
                          ? "This proposal was declined. The credit was spent on send."
                          : "Closed without connecting. Nothing was shared."}
                    </div>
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
