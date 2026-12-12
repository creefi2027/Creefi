import {
  GaugeIcon,
  SearchIcon,
  UsersIcon,
  ClipboardListIcon,
  CoinsIcon,
  ScaleIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { PortalShell } from "@/components/layout/PortalShell";
import { Panel, StatCard } from "@/components/dashboard/cards";
import { Bars, Gauge } from "@/components/dashboard/widgets";
import { lastDays } from "@/lib/dashboard";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import { TierBadge } from "@/components/creefi/TierBadge";
import {
  RateLimitForm,
  ResetLinkButton,
  SuspendForm,
  BoostConfigForm,
  DisputeResolution,
  PricingForm,
  VerificationDecision,
} from "@/components/admin/AdminForms";
import { apiGet } from "@/lib/apiServer";
import type { Tier } from "@/lib/creatorsData";
import { formatNumber } from "@/lib/utils";

interface Queue {
  total: number;
  requests: Array<{
    id: string;
    createdAt: string;
    kycDocCount: number;
    creator: {
      id: string;
      displayName: string;
      tier: Tier;
      followerCount: number;
      engagementRate: number;
      city?: string;
    };
  }>;
}

interface Ledger {
  total: number;
  untraceableSpends: number;
  entries: Array<{
    brandName: string;
    type: string;
    amount: number;
    createdAt: string;
    refDetail?: string;
  }>;
}

interface Reconciliation {
  checkedAt: string;
  walletsChecked: number;
  ok: boolean;
  mismatches: Array<{
    brandId: string;
    brandName: string;
    balance: number;
    expectedBalance: number;
    reserved: number;
    expectedReserved: number;
    openReservations: number;
  }>;
}

interface Disputes {
  total: number;
  disputes: Array<{
    dealId: string;
    amountPaise: number;
    raisedAt: string;
    proposal: { briefText: string } | null;
  }>;
}

interface Boost {
  tierWeights: Record<string, number>;
  engagementWeight: number;
  responseWeight: number;
  dealRateWeight: number;
}

interface Pricing {
  creditPacks: Array<{ id: string; name: string; credits: number; pricePaise: number; popular?: boolean }>;
  plans: Array<{ plan: string; monthlyCredits: number; monthlyPricePaise: number }>;
  escrowFeePaise: number;
  gstRatePercent: number;
}

interface AuditLog {
  total: number;
  entries: Array<{
    id: string;
    action: string;
    targetType: string;
    timestamp: string;
    metadata: Record<string, unknown> | null;
  }>;
}

const rupees = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

const at = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

const TABS = ["verification", "ledger", "disputes", "accounts", "boost", "limits", "pricing", "audit"] as const;

interface RateLimits {
  proposalWindowMinutes: number;
  proposalMaxPerWindow: number;
  updatedAt: string | null;
}

interface Accounts {
  accounts: Array<{
    id: string;
    role: "brand" | "creator" | "admin";
    email: string;
    name: string | null;
    status: "active" | "suspended" | "deleted";
    createdAt: string;
  }>;
  total: number;
  page: number;
  limit: number;
}

const ROLES = ["brand", "creator", "admin"] as const;
/** Wallet movements that take credits away from a brand's available balance. */
const OUTFLOW = new Set(["spend", "reserve", "consume"]);

export default async function AdminPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ tab?: string; q?: string; role?: string; page?: string }>;
}) {
  const searchParams = await searchParamsPromise;
  const tab = TABS.find((t) => t === searchParams.tab) ?? "verification";
  // Each panel degrades on its own; one failing endpoint must not blank the console.
  const accountQs = new URLSearchParams();
  if (searchParams.q) accountQs.set("q", searchParams.q.slice(0, 120));
  const roleFilter = ROLES.find((r) => r === searchParams.role);
  if (roleFilter) accountQs.set("role", roleFilter);
  accountQs.set("page", String(Math.max(1, Number(searchParams.page) || 1)));

  const [queue, ledger, disputes, boost, pricing, audit, recon, limits, accounts] = await Promise.all([
    apiGet<Queue>("/admin/verification-queue").catch(() => null),
    apiGet<Ledger>("/admin/credit-ledger?limit=100").catch(() => null),
    apiGet<Disputes>("/admin/disputes").catch(() => null),
    apiGet<Boost>("/admin/boost-config").catch(() => null),
    apiGet<Pricing>("/admin/pricing").catch(() => null),
    apiGet<AuditLog>("/admin/audit-log?limit=25").catch(() => null),
    apiGet<Reconciliation>("/admin/credit-reconciliation").catch(() => null),
    apiGet<RateLimits>("/admin/rate-limits").catch(() => null),
    // Sign-in emails are listed only when the accounts tab is actually open.
    tab === "accounts"
      ? apiGet<Accounts>(`/admin/accounts?${accountQs}`).catch(() => null)
      : Promise.resolve(null),
  ]);

  // Document names per pending application (keys only; the file opens via a
  // logged route). The queue page is small, so a parallel fetch per row is fine.
  const docsByRequest = new Map(
    await Promise.all(
      (queue?.requests ?? []).map(
        async (r) =>
          [
            r.id,
            (
              await apiGet<{ documents: Array<{ key: string; name: string }> }>(
                `/admin/verification/${r.id}/documents`,
              ).catch(() => ({ documents: [] }))
            ).documents,
          ] as const,
      ),
    ),
  );

  const ledgerRows = ledger?.entries ?? [];
  const oldest = queue?.requests.length
    ? [...queue.requests].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
    : null;
  const reconciled = recon && recon.walletsChecked > 0
    ? (recon.walletsChecked - recon.mismatches.length) / recon.walletsChecked
    : null;

  return (
    <PortalShell
      eyebrow="GrindX operations"
      title="Admin console"
      description="Verification, the credit ledger, boost weights, pricing and disputes. Every action here is audited."
    >
      <div className="flex flex-col gap-5">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
          <StatCard
            hero
            label="Pending verifications"
            value={queue?.total ?? null}
            icon={ClipboardListIcon}
            href="/admin?tab=verification#console"
            sub="KYC plus engagement audit"
          />
          <StatCard
            label="Open disputes"
            value={disputes?.total ?? null}
            icon={ScaleIcon}
            href="/admin?tab=disputes#console"
            sub="Escrow deals awaiting a decision"
          />
          <StatCard
            label="Ledger entries"
            value={ledger?.total ?? null}
            icon={CoinsIcon}
            href="/admin?tab=ledger#console"
            sub="Append-only wallet movements"
          />
          <StatCard
            label="Audited actions"
            value={audit?.total ?? null}
            icon={ScrollTextIcon}
            href="/admin?tab=audit#console"
            sub="Admin mutations on record"
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-6"
            title="Credit movement"
            description="Ledger entries per day, last 7 days (latest 100)"
            action={{ href: "/admin?tab=ledger#console", label: "Open ledger" }}
          >
            <Bars
              data={lastDays(ledgerRows, (r) => !OUTFLOW.has(r.type))}
              solidLabel="Top-ups and returns"
              hatchedLabel="Spends and holds"
            />
          </Panel>

          <Panel className="lg:col-span-3" title="Wallets reconciled" description="Balance equals its movements">
            <div className="flex flex-1 items-center justify-center">
              <Gauge
                value={reconciled}
                caption={
                  recon
                    ? `${recon.walletsChecked - recon.mismatches.length} of ${recon.walletsChecked} wallets · ${new Date(recon.checkedAt).toLocaleTimeString("en-IN", { timeStyle: "short" })}`
                    : "Reconciliation unavailable"
                }
              />
            </div>
          </Panel>

          <Panel className="lg:col-span-3" title="Next up">
            <div className="flex flex-1 flex-col justify-between gap-4">
              {oldest ? (
                <div className="flex flex-col gap-1">
                  <p className="text-lg font-semibold leading-snug text-[var(--fy-ink)]">
                    Review {oldest.creator.displayName}
                  </p>
                  <p className="text-xs text-[var(--fy-mute)]">Waiting since {at(oldest.createdAt)}</p>
                </div>
              ) : (
                <p className="text-sm text-[var(--fy-mute)]">The verification queue is empty.</p>
              )}
              <Link
                href={oldest ? "/admin?tab=verification#console" : "/admin?tab=audit#console"}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--fy-a)] text-sm font-semibold text-white transition-colors hover:bg-[var(--fy-deep)]"
              >
                {oldest ? "Open queue" : "Review audit log"}
              </Link>
            </div>
          </Panel>
        </section>

        {recon && !recon.ok && (
          <Alert variant="destructive">
            <CoinsIcon />
            <AlertTitle>Credit ledger mismatch in {recon.mismatches.length} wallet(s)</AlertTitle>
            <AlertDescription>
              <ul className="mt-1 list-disc pl-4">
                {recon.mismatches.map((m) => (
                  <li key={m.brandId} className="font-number text-xs">
                    {m.brandName || m.brandId}: available {m.balance} (expected {m.expectedBalance}),
                    reserved {m.reserved} (expected {m.expectedReserved}, open {m.openReservations}).
                    Investigate before any adjustment — corrections must be compensating entries.
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <Alert className="fy-card border-0">
          <ShieldCheckIcon />
          <AlertTitle>Every action here is logged</AlertTitle>
          <AlertDescription>
            Admin mutations write an AuditLog entry with no exceptions. Admin access does not include
            creator contact details — that stays behind the creator&apos;s own decision.
          </AlertDescription>
        </Alert>

        {/* key remounts on ?tab= so sidebar links switch the open section. */}
        <Tabs key={tab} defaultValue={tab} id="console" className="scroll-mt-24">
          <TabsList className="fy-seg h-auto w-full justify-start overflow-x-auto sm:w-fit">
            <TabsTrigger value="verification" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Verification</TabsTrigger>
            <TabsTrigger value="ledger" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Credit ledger</TabsTrigger>
            <TabsTrigger value="disputes" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Disputes</TabsTrigger>
            <TabsTrigger value="accounts" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Accounts</TabsTrigger>
            <TabsTrigger value="boost" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Boost</TabsTrigger>
            <TabsTrigger value="limits" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Limits</TabsTrigger>
            <TabsTrigger value="pricing" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Pricing</TabsTrigger>
            <TabsTrigger value="audit" className="min-h-9 rounded-full px-4 data-[state=active]:bg-white data-[state=active]:text-[var(--fy-deep)] data-[state=active]:shadow-sm">Audit log</TabsTrigger>
          </TabsList>

          {/* ------------------------------------------------ verification -- */}
          <TabsContent value="verification">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="font-heading">Awaiting review</CardTitle>
                <CardDescription>
                  KYC plus engagement audit. Approving grants the Pro Creator badge. Documents are
                  never displayed here — only how many were submitted.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {!queue || queue.requests.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Nothing waiting for review.
                  </p>
                ) : (
                  queue.requests.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-col gap-3 rounded-xl border border-border p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <TierBadge tier={row.creator.tier} />
                        <span className="font-heading text-sm font-bold text-foreground">
                          {row.creator.displayName}
                        </span>
                        <span className="font-number text-xs text-muted-foreground">
                          {formatNumber(row.creator.followerCount)} · {row.creator.engagementRate}%
                        </span>
                        <StatusBadge tone="neutral">
                          {row.kycDocCount} document{row.kycDocCount === 1 ? "" : "s"}
                        </StatusBadge>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {at(row.createdAt)}
                        </span>
                      </div>
                      {(docsByRequest.get(row.id) ?? []).length > 0 && (
                        <ul className="flex flex-wrap gap-2" aria-label="KYC documents">
                          {docsByRequest.get(row.id)!.map((d) => (
                            <li key={d.key}>
                              {/* Opens through a route handler; the API logs every view. */}
                              <a
                                href={`/admin/kyc/${row.id}/${encodeURIComponent(d.key)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium hover:bg-secondary"
                              >
                                {d.name}
                                <span className="text-muted-foreground">· view (logged)</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                      <VerificationDecision requestId={row.id} />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ----------------------------------------------------- ledger -- */}
          <TabsContent value="ledger">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="font-heading">Credit ledger</CardTitle>
                <CardDescription>
                  Every credit traceable to a proposal or a payment.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col py-2">
                {ledger && ledger.untraceableSpends > 0 && (
                  <Alert variant="destructive" className="mb-3">
                    <AlertTitle>
                      {ledger.untraceableSpends} spend
                      {ledger.untraceableSpends === 1 ? "" : "s"} with no reference
                    </AlertTitle>
                    <AlertDescription>
                      Every spend should point at a proposal. These do not — worth investigating.
                    </AlertDescription>
                  </Alert>
                )}

                {!ledger || ledger.entries.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No credit movement yet.
                  </p>
                ) : (
                  ledger.entries.slice(0, 25).map((row, index) => (
                    <div key={`${row.createdAt}-${index}`}>
                      {index > 0 && <Separator />}
                      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-foreground">
                            {row.brandName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {row.refDetail ?? "no reference"} · {at(row.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusBadge tone={OUTFLOW.has(row.type) ? "neutral" : "success"}>
                            {row.type}
                          </StatusBadge>
                          <span className="font-number text-sm font-bold text-foreground">
                            {OUTFLOW.has(row.type) ? `-${row.amount}` : `+${row.amount}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* --------------------------------------------------- disputes -- */}
          <TabsContent value="disputes">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="font-heading">Dispute workspace</CardTitle>
                <CardDescription>
                  Escrow is frozen until resolved. Your reasoning is recorded.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {!disputes || disputes.disputes.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No open disputes.
                  </p>
                ) : (
                  disputes.disputes.map((row) => (
                    <div
                      key={row.dealId}
                      className="flex flex-col gap-3 rounded-xl border border-border p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone="warning">disputed</StatusBadge>
                        <span className="font-number text-sm font-bold text-foreground">
                          {rupees(row.amountPaise)}
                        </span>
                        <span className="ml-auto text-xs text-muted-foreground">
                          {at(row.raisedAt)}
                        </span>
                      </div>
                      {row.proposal && (
                        <p className="text-sm text-muted-foreground">
                          &ldquo;{row.proposal.briefText}&rdquo;
                        </p>
                      )}
                      <DisputeResolution dealId={row.dealId} />
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* --------------------------------------------------- accounts -- */}
          <TabsContent value="accounts">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-heading">
                  <UsersIcon className="size-5 text-primary" aria-hidden />
                  Accounts
                </CardTitle>
                <CardDescription>
                  Find an account by sign-in email. Issue a single-use reset link after you have
                  verified the request, or suspend an account for abuse. Creator contact details are
                  never shown here.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <form method="get" className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="tab" value="accounts" />
                  <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-medium">
                    Sign-in email contains
                    <input
                      name="q"
                      defaultValue={searchParams.q ?? ""}
                      placeholder="name@company.in"
                      className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium">
                    Role
                    <select
                      name="role"
                      defaultValue={roleFilter ?? ""}
                      className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="">Any</option>
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="submit"
                    className="btn-liquid inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold"
                  >
                    <SearchIcon className="size-4" aria-hidden />
                    Search
                  </button>
                </form>

                {!accounts ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Could not load accounts.
                  </p>
                ) : accounts.accounts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No accounts match.</p>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {formatNumber(accounts.total)} account{accounts.total === 1 ? "" : "s"}
                    </p>
                    <ul className="flex flex-col divide-y divide-border">
                      {accounts.accounts.map((a) => (
                        <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                          <div className="flex min-w-0 flex-col gap-1">
                            <span className="truncate font-semibold">{a.name ?? a.email}</span>
                            <span className="truncate text-xs text-muted-foreground">{a.email}</span>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge tone="neutral">{a.role}</StatusBadge>
                              <StatusBadge
                                tone={a.status === "active" ? "success" : a.status === "suspended" ? "warning" : "neutral"}
                              >
                                {a.status}
                              </StatusBadge>
                              <span className="text-xs text-muted-foreground">joined {at(a.createdAt)}</span>
                            </div>
                          </div>
                          {a.role !== "admin" && a.status !== "deleted" && (
                            <div className="flex flex-wrap items-start gap-2">
                              {a.status === "active" && <ResetLinkButton userId={a.id} />}
                              <SuspendForm userId={a.id} suspended={a.status === "suspended"} />
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                    {accounts.total > accounts.limit && (
                      <div className="flex gap-2 text-sm">
                        {accounts.page > 1 && (
                          <Link
                            className="font-semibold text-primary"
                            href={`/admin?${new URLSearchParams({ ...Object.fromEntries(accountQs), tab: "accounts", page: String(accounts.page - 1) })}#console`}
                          >
                            Previous
                          </Link>
                        )}
                        {accounts.page * accounts.limit < accounts.total && (
                          <Link
                            className="font-semibold text-primary"
                            href={`/admin?${new URLSearchParams({ ...Object.fromEntries(accountQs), tab: "accounts", page: String(accounts.page + 1) })}#console`}
                          >
                            Next
                          </Link>
                        )}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ------------------------------------------------------ boost -- */}
          <TabsContent value="boost">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-heading">
                  <SlidersHorizontalIcon className="size-5 text-primary" aria-hidden />
                  Boost weights
                </CardTitle>
                <CardDescription>
                  Ranking reads these live from the BoostConfig singleton — never hardcoded in the
                  search query.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {boost ? (
                  <BoostConfigForm
                    tierWeights={boost.tierWeights}
                    engagementWeight={boost.engagementWeight}
                    responseWeight={boost.responseWeight}
                    dealRateWeight={boost.dealRateWeight}
                  />
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Could not load the boost config.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ----------------------------------------------------- limits -- */}
          <TabsContent value="limits">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-heading">
                  <GaugeIcon className="size-5 text-primary" aria-hidden />
                  Proposal send limit
                </CardTitle>
                <CardDescription>
                  Credits deter spam; this limit controls it (Rule 13). Read live on every send.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {limits ? (
                  <RateLimitForm
                    proposalMaxPerWindow={limits.proposalMaxPerWindow}
                    proposalWindowMinutes={limits.proposalWindowMinutes}
                  />
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Could not load the limit.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ---------------------------------------------------- pricing -- */}
          <TabsContent value="pricing">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="font-heading">Pricing</CardTitle>
                <CardDescription>
                  The live catalogue: credit packs, monthly plans, the flat escrow fee and GST.
                  Saved changes reach the public pricing page and the next checkout at once.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {pricing ? (
                  <PricingForm
                    creditPacks={pricing.creditPacks}
                    plans={pricing.plans}
                    escrowFeePaise={pricing.escrowFeePaise}
                    gstRatePercent={pricing.gstRatePercent}
                  />
                ) : (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Could not load pricing.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ------------------------------------------------------ audit -- */}
          <TabsContent value="audit">
            <Card className="fy-card border-0">
              <CardHeader>
                <CardTitle className="font-heading">Audit log</CardTitle>
                <CardDescription>Every admin mutation, newest first.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col py-2">
                {!audit || audit.entries.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No admin actions recorded yet.
                  </p>
                ) : (
                  audit.entries.map((entry, index) => (
                    <div key={entry.id}>
                      {index > 0 && <Separator />}
                      <div className="flex flex-col gap-1 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-number text-sm font-semibold text-foreground">
                            {entry.action}
                          </span>
                          <StatusBadge tone="info">{entry.targetType}</StatusBadge>
                          <span className="ml-auto text-xs text-muted-foreground">
                            {at(entry.timestamp)}
                          </span>
                        </div>
                        {entry.metadata && (
                          <pre className="overflow-x-auto rounded-lg bg-muted/60 p-2 text-[0.7rem] leading-relaxed text-muted-foreground">
                            {JSON.stringify(entry.metadata, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PortalShell>
  );
}
