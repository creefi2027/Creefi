import Link from "next/link";
import {
  CalendarClockIcon,
  CheckCircle2Icon,
  CircleIcon,
  InboxIcon,
  LockKeyholeIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { Panel, PersonRow, StatCard } from "@/components/dashboard/cards";
import { Bars, Gauge, ProposalFeed, ResponseClock, type FeedRow } from "@/components/dashboard/widgets";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import { TierBadge } from "@/components/creefi/TierBadge";
import { apiGet } from "@/lib/apiServer";
import { getFeatures } from "@/lib/features";
import { TIER_LABELS, TIER_RANGES, type Tier } from "@/lib/creatorsData";
import { lastDays, shortDay, soonest } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

interface Profile {
  displayName: string;
  bio: string;
  categories: string[];
  tier: Tier;
  followerCount: number;
  engagementRate: number;
  autoShareContact: boolean;
  autoShareAllowed: boolean;
  verifiedBadge: boolean;
  portfolioUrls: string[];
  socialAccounts: { platform: string }[];
  city?: string;
}
interface InboxRow {
  id: string;
  brand: { id: string; companyName: string; city?: string; industryCategory?: string };
  briefText: string;
  status: string;
  expiresAt?: string;
  createdAt: string;
}
interface Inbox {
  proposals: InboxRow[];
  total: number;
}
interface Reveal {
  id: string;
  brandId: string;
  sharedFields: string[];
  status: string;
}

export default async function CreatorDashboardPage() {
  // Each panel degrades on its own; one failing call must not blank the page.
  const [me, inbox, revealList, flags] = await Promise.all([
    apiGet<{ profile: Profile }>("/profile").catch(() => null),
    apiGet<Inbox>("/proposals/inbox?limit=100").catch(() => null),
    apiGet<{ reveals: Reveal[] }>("/reveals").catch(() => null),
    getFeatures(),
  ]);

  const profile = me?.profile ?? null;
  const rows = inbox?.proposals ?? [];
  const waiting = rows.filter((r) => r.status === "sent");
  const responded = rows.filter((r) => r.status !== "sent").length;
  const responseRate = rows.length ? responded / rows.length : null;
  const next = soonest(rows);
  const grants = (revealList?.reveals ?? []).filter((r) => r.status === "granted");
  const brandName = new Map(rows.map((r) => [r.brand.id, r.brand.companyName]));
  // Latest open thread per counterpart; rows arrive newest first.
  const connected = rows
    .filter((r) => r.status === "accepted")
    .filter((r, i, all) => all.findIndex((x) => x.status === "accepted" && x.brand.id === r.brand.id) === i)
    .slice(0, 4);

  const checklist = profile
    ? [
        { label: "Bio written", done: profile.bio.trim().length > 0 },
        { label: "Categories chosen", done: profile.categories.length > 0 },
        { label: "Social account connected", done: profile.socialAccounts.length > 0 },
        { label: "Portfolio link added", done: profile.portfolioUrls.length > 0 },
        { label: "City set", done: Boolean(profile.city) },
        { label: "Pro Creator badge", done: profile.verifiedBadge },
      ]
    : [];
  const strength = checklist.length ? checklist.filter((c) => c.done).length / checklist.length : 0;

  const feed: FeedRow[] = rows.map((r) => ({
    id: r.id,
    name: r.brand.companyName,
    sub: r.briefText,
    status: r.status,
    date: shortDay(r.createdAt),
    href: r.status === "accepted" ? `/chat/proposal/${r.id}` : "/creator/proposals",
  }));

  return (
    <PortalShell
      eyebrow="Creator portal"
      title={profile ? `Hi, ${profile.displayName.split(" ")[0]}` : "Overview"}
      description="Your reach, your inbox, and exactly who can contact you."
      action={{ href: "/creator/proposals", label: "Open inbox" }}
    >
      <div className="flex flex-col gap-5">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
          <StatCard
            hero
            label="Followers"
            value={profile?.followerCount ?? null}
            format="compact"
            icon={UsersIcon}
            href="/creator/profile"
            sub={
              profile
                ? `${TIER_LABELS[profile.tier]} tier (${TIER_RANGES[profile.tier]}) · synced via OAuth`
                : "Connect a social account"
            }
          />
          <StatCard
            label="Engagement rate"
            value={profile?.engagementRate ?? null}
            decimals={1}
            suffix="%"
            icon={TrendingUpIcon}
            href="/creator/profile"
            sub="From your connected account"
          />
          <StatCard
            label="Briefs waiting"
            value={inbox ? waiting.length : null}
            icon={InboxIcon}
            href="/creator/proposals"
            sub="Replying and declining are free"
          />
          <StatCard
            label="Brands with your contact"
            value={revealList ? grants.length : null}
            icon={LockKeyholeIcon}
            href="/creator/proposals"
            sub="Only ones you chose to share with"
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-6"
            title="Brief activity"
            description="Briefs received per day, last 7 days"
            action={{ href: "/creator/proposals", label: "Open inbox" }}
          >
            <Bars data={lastDays(rows, (r) => r.status === "accepted")} solidLabel="Accepted" hatchedLabel="Other briefs" />
          </Panel>

          <Panel className="lg:col-span-3" title="Response rate" description="Briefs you have answered">
            <div className="flex flex-1 items-center justify-center">
              <Gauge
                value={responseRate}
                caption={rows.length ? `${responded} of ${rows.length} briefs answered` : "No briefs yet"}
              />
            </div>
          </Panel>

          <Panel className="lg:col-span-3" title="Next up">
            <div className="flex flex-1 flex-col justify-between gap-4">
              {next ? (
                <div className="flex flex-col gap-1">
                  <p className="text-lg font-semibold leading-snug text-[var(--fy-ink)]">
                    Reply to {next.brand.companyName}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[var(--fy-mute)]">
                    <CalendarClockIcon className="size-3.5" aria-hidden />
                    Window closes {shortDay(next.expiresAt!)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-[var(--fy-mute)]">
                  No brief is waiting on you. A complete profile ranks higher in brand search.
                </p>
              )}
              <Link
                href={next ? "/creator/proposals" : "/creator/profile"}
                className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--fy-a)] text-sm font-semibold text-white transition-colors hover:bg-[var(--fy-deep)]"
              >
                {next ? "Open inbox" : "Polish your profile"}
              </Link>
            </div>
          </Panel>
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel className="lg:col-span-7" title="Recent briefs" action={{ href: "/creator/proposals", label: "Open inbox" }}>
            <ProposalFeed rows={feed} emptyText="No briefs here yet. Brands find you through the directory." />
          </Panel>

          <Panel
            className="lg:col-span-5"
            title="Contact control"
            description="Nothing leaves your profile unless you say so."
            action={{ href: "/creator/profile", label: "Manage sharing" }}
          >
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--fy-bg)] px-4 py-3">
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-[var(--fy-ink)]">Auto-share on accept</span>
                <span className="text-xs text-[var(--fy-mute)]">
                  {profile && !profile.autoShareAllowed
                    ? "Available to nano and micro creators only"
                    : "Shares your chosen fields when you accept"}
                </span>
              </span>
              <StatusBadge tone={profile?.autoShareContact ? "success" : "neutral"}>
                {profile?.autoShareContact ? "On" : "Off"}
              </StatusBadge>
            </div>
            {grants.length === 0 ? (
              <p className="text-sm text-[var(--fy-mute)]">No brand holds your contact details.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-[var(--fy-line)]">
                {grants.slice(0, 4).map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="truncate text-sm font-medium text-[var(--fy-ink)]">
                      {brandName.get(g.brandId) ?? "A brand"}
                    </span>
                    <span className="text-xs text-[var(--fy-mute)]">{g.sharedFields.join(" + ")}</span>
                  </li>
                ))}
              </ul>
            )}
            {connected.length > 0 && (
              <>
                <p className="pt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#7a8aa8]">Open chats</p>
                <ul className="-mt-2 flex flex-col divide-y divide-[var(--fy-line)]">
                  {connected.map((r) => (
                    <PersonRow
                      key={r.id}
                      name={r.brand.companyName}
                      sub={[r.brand.industryCategory, r.brand.city].filter(Boolean).join(" · ")}
                      href={`/chat/proposal/${r.id}`}
                      cta="Open chat"
                    />
                  ))}
                </ul>
              </>
            )}
          </Panel>
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-7"
            title="Profile strength"
            description="What brands can judge you on before they spend a credit"
            action={{ href: "/creator/profile", label: "Edit profile" }}
          >
            <div className="flex items-center gap-4">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--fy-soft)]">
                <div className="fy-solid h-full rounded-full" style={{ width: `${Math.round(strength * 100)}%` }} />
              </div>
              <span className="font-number text-sm font-semibold text-[var(--fy-ink)]">{Math.round(strength * 100)}%</span>
            </div>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm">
                  {c.done ? (
                    <CheckCircle2Icon className="size-4 text-[var(--fy-a)]" aria-hidden />
                  ) : (
                    <CircleIcon className="size-4 text-[#9fb2d8]" aria-hidden />
                  )}
                  <span className={cn(c.done ? "text-[var(--fy-ink)]" : "text-[var(--fy-mute)]")}>
                    {c.label}
                    <span className="sr-only">{c.done ? " — done" : " — to do"}</span>
                  </span>
                </li>
              ))}
            </ul>
            {profile && (
              <div className="flex items-center gap-2 text-xs text-[var(--fy-mute)]">
                Current tier <TierBadge tier={profile.tier} showRange /> — derived from your follower count, never self-set.
              </div>
            )}
          </Panel>

          <section className="fy-swirl flex min-w-0 flex-col justify-between gap-5 p-6 lg:col-span-5" aria-label="Response clock">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white/90">Response clock</p>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[0.7rem] font-semibold text-white/80">
                {flags.responseWindowHours}h window
              </span>
            </div>
            <ResponseClock target={next?.expiresAt ?? null} />
            <p className="text-xs leading-relaxed text-white/75">
              {next
                ? `Time left to answer ${next.brand.companyName}. Fast replies lift your ranking in brand search.`
                : "No brief is waiting on you. The clock starts when a brand sends one."}
            </p>
          </section>
        </section>
      </div>
    </PortalShell>
  );
}
