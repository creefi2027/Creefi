import Link from "next/link";
import { CalendarClockIcon, CoinsIcon, HourglassIcon, MessagesSquareIcon, SendIcon } from "lucide-react";
import { PortalShell } from "@/components/layout/PortalShell";
import { Panel, PersonRow, Pipeline, StatCard } from "@/components/dashboard/cards";
import { Bars, Gauge, ProposalFeed, ResponseClock, type FeedRow } from "@/components/dashboard/widgets";
import { apiGet } from "@/lib/apiServer";
import { getFeatures } from "@/lib/features";
import { TIER_LABELS, type Tier } from "@/lib/creatorsData";
import { lastDays, shortDay, soonest } from "@/lib/dashboard";

interface Wallet {
  balance: number;
  reserved?: number;
}
interface ProposalRow {
  id: string;
  creator: { id: string; displayName: string; tier: Tier; city?: string };
  briefText: string;
  status: string;
  expiresAt?: string;
  createdAt: string;
}
interface ProposalList {
  proposals: ProposalRow[];
  total: number;
}

const count = (path: string) =>
  apiGet<ProposalList>(path)
    .then((r) => r.total)
    .catch(() => null);

export default async function ClientDashboardPage() {
  // Each panel degrades on its own; one failing call must not blank the page.
  const [wallet, all, sent, accepted, declined, flags] = await Promise.all([
    apiGet<Wallet>("/credits/balance").catch(() => null),
    apiGet<ProposalList>("/proposals?limit=100").catch(() => null),
    count("/proposals?status=sent&limit=1"),
    count("/proposals?status=accepted&limit=1"),
    count("/proposals?status=declined&limit=1"),
    getFeatures(),
  ]);

  const rows = all?.proposals ?? [];
  const total = all?.total ?? null;
  const closed = total !== null && sent !== null && accepted !== null && declined !== null
    ? Math.max(0, total - sent - accepted - declined)
    : 0;
  const decided = (accepted ?? 0) + (declined ?? 0) + closed;
  const acceptance = decided > 0 ? (accepted ?? 0) / decided : null;
  const next = soonest(rows);
  // Latest open thread per counterpart; rows arrive newest first.
  const connected = rows
    .filter((r) => r.status === "accepted")
    .filter((r, i, all) => all.findIndex((x) => x.status === "accepted" && x.creator.id === r.creator.id) === i)
    .slice(0, 4);

  const feed: FeedRow[] = rows.map((r) => ({
    id: r.id,
    name: r.creator.displayName,
    sub: r.briefText,
    status: r.status,
    date: shortDay(r.createdAt),
    href: r.status === "accepted" ? `/chat/proposal/${r.id}` : "/client/proposals",
    tier: r.creator.tier,
  }));

  return (
    <PortalShell
      eyebrow="Brand portal"
      title="Overview"
      description="Your credits, the briefs you have sent, and the creators who said yes."
      action={{ href: "/directory", label: "Find creators" }}
    >
      <div className="flex flex-col gap-5">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
          <StatCard
            hero
            label="Credits available"
            value={wallet?.balance ?? null}
            icon={CoinsIcon}
            href="/client/credits"
            sub={
              flags.protectedCredits
                ? `${wallet?.reserved ?? 0} held on open requests`
                : "One credit sends one proposal"
            }
          />
          <StatCard label="Proposals sent" value={total} icon={SendIcon} href="/client/proposals" sub="All time" />
          <StatCard
            label="Connected"
            value={accepted}
            icon={MessagesSquareIcon}
            href="/client/proposals?status=accepted"
            sub="Chat open with these creators"
          />
          <StatCard
            label="Awaiting reply"
            value={sent}
            icon={HourglassIcon}
            href="/client/proposals?status=sent"
            sub={`${flags.responseWindowHours}h response window`}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-6"
            title="Proposal activity"
            description="Briefs sent per day, last 7 days"
            action={{ href: "/client/proposals", label: "All proposals" }}
          >
            <Bars
              data={lastDays(rows, (r) => r.status === "accepted")}
              solidLabel="Connected"
              hatchedLabel="Other briefs"
            />
          </Panel>

          <Panel className="lg:col-span-3" title="Acceptance rate" description="Of briefs that got an outcome">
            <div className="flex flex-1 items-center justify-center">
              <Gauge value={acceptance} caption={decided ? `${accepted ?? 0} of ${decided} decided briefs` : "No decided briefs yet"} />
            </div>
          </Panel>

          <Panel className="lg:col-span-3" title="Next up">
            {next ? (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <p className="text-lg font-semibold leading-snug text-[var(--fy-ink)]">
                    Waiting on {next.creator.displayName}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[var(--fy-mute)]">
                    <CalendarClockIcon className="size-3.5" aria-hidden />
                    Window closes {shortDay(next.expiresAt!)}
                  </p>
                </div>
                <Link
                  href="/client/proposals?status=sent"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--fy-a)] text-sm font-semibold text-white transition-colors hover:bg-[var(--fy-deep)]"
                >
                  View pending briefs
                </Link>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-sm text-[var(--fy-mute)]">
                  {wallet?.balance === 0
                    ? "You are out of credits. Top up to send your next brief."
                    : "Nothing is waiting on a creator right now."}
                </p>
                <Link
                  href={wallet?.balance === 0 ? "/client/credits" : "/directory"}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[var(--fy-a)] text-sm font-semibold text-white transition-colors hover:bg-[var(--fy-deep)]"
                >
                  {wallet?.balance === 0 ? "Buy credits" : "Find a creator"}
                </Link>
              </div>
            )}
          </Panel>
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel
            className="lg:col-span-7"
            title="Recent proposals"
            action={{ href: "/client/proposals", label: "All proposals" }}
          >
            <ProposalFeed rows={feed} emptyText="No proposals here yet. Browse the directory to send your first." />
          </Panel>

          <Panel
            className="lg:col-span-5"
            title="Conversations"
            description="Creators who accepted. Contact stays private until they share it."
          >
            {connected.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--fy-mute)]">
                When a creator accepts your brief, the chat opens here.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-[var(--fy-line)]">
                {connected.map((r) => (
                  <PersonRow
                    key={r.id}
                    name={r.creator.displayName}
                    sub={[TIER_LABELS[r.creator.tier], r.creator.city].filter(Boolean).join(" · ")}
                    href={`/chat/proposal/${r.id}`}
                    cta="Open chat"
                  />
                ))}
              </ul>
            )}
          </Panel>
        </section>

        <section className="grid gap-4 lg:grid-cols-12">
          <Panel className="lg:col-span-7" title="Pipeline" description="Where every brief you have sent stands">
            <Pipeline
              segments={[
                { label: "Connected", count: accepted ?? 0, fill: "solid" },
                { label: "Awaiting reply", count: sent ?? 0, fill: "hatch" },
                { label: "Declined", count: declined ?? 0, fill: "#99C4FF" },
                { label: "Expired or withdrawn", count: closed, fill: "#D5DEEC" },
              ]}
            />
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
                ? `Time left for ${next.creator.displayName} to reply. ${
                    flags.protectedCredits
                      ? "If the window closes without a reply, the reserved credit returns to your balance."
                      : "The request expires if the creator does not reply in time."
                  }`
                : "No brief is waiting on a reply. The clock starts when you send one."}
            </p>
          </section>
        </section>
      </div>
    </PortalShell>
  );
}
