import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  BadgeCheckIcon,
  CoinsIcon,
  HandshakeIcon,
  ImageIcon,
  MapPinIcon,
  RouteIcon,
  TrendingUpIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { Reveal } from "@/components/brand/Reveal";
import { GatedContactCard } from "@/components/creators/GatedContactCard";
import { SendProposalButton } from "@/components/creators/SendProposalButton";
import { TierBadge } from "@/components/creefi/TierBadge";
import { categoryLabel, TIER_RANGES } from "@/lib/creatorsData";
import { fetchCreator } from "@/lib/api";
import { getFeatures } from "@/lib/features";
import { formatNumber } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const creator = await fetchCreator((await params).id);
  if (!creator) return { title: "Creator not found" };

  return {
    title: creator.displayName,
    description: creator.bio.slice(0, 155),
  };
}

/**
 * Masked public profile — CLAUDE.md Section 5.
 *
 * Server-rendered. `creator.contact` arrives from the API already resolved and
 * is always null on this route, for every caller, signed in or not. The page
 * cannot widen that: it has no reveal lookup of its own.
 */
export default async function CreatorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [creator, flags] = await Promise.all([fetchCreator(id), getFeatures()]);
  if (!creator) notFound();

  const initials = creator.displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  const firstName = creator.displayName.split(" ")[0] ?? creator.displayName;

  // Explain the credit before the action (reserved vs charged), mirroring the
  // wording in ProposalModal so the two never disagree.
  const creditNote = flags.protectedCredits
    ? `One credit is reserved when you send. It is used only if the request is accepted — by ${firstName}, or by you accepting their counter — within ${flags.responseWindowHours} hours; otherwise it comes back to you.`
    : "One credit is charged when you send the proposal.";

  const steps = [
    flags.protectedCredits
      ? "You send a brief. One credit is reserved, used only if the request is accepted."
      : "You send a brief. One credit is charged on send.",
    `${firstName} accepts or declines — declining costs them nothing.`,
    "If accepted, a masked chat opens between the two of you.",
    "They choose whether to share contact details, and which ones.",
  ];

  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        {/* Ocean band: same pattern as PageHero, pulled under the sticky glass header. */}
        <section className="bg-hero band-card relative isolate mt-2 overflow-hidden">
          <span className="orb orb-cyan -right-24 -top-24 size-[26rem]" aria-hidden />
          <span
            className="orb orb-blue -bottom-32 -left-20 size-[24rem]"
            style={{ animationDelay: "-6s" }}
            aria-hidden
          />
          <NetworkBackdrop className="opacity-50" />

          <div className="relative z-[2] mx-auto w-full max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pb-36 sm:pt-10 lg:px-8">
            <Link
              href="/directory"
              className="btn-quiet inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0]"
            >
              <ArrowLeftIcon className="size-4" aria-hidden />
              Back to directory
            </Link>

            <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex min-w-0 flex-col items-start gap-6 sm:flex-row sm:items-center">
                {/* Avatar as a large node with a pulsing ring (brand motif). */}
                <div aria-hidden className="relative grid size-28 shrink-0 place-items-center sm:size-32">
                  <span className="absolute -inset-3 rounded-full bg-[#01CFF0]/25 blur-2xl" />
                  <span className="anim-pulse-ring absolute inset-0 rounded-full border-2 border-[#5BE8FF]" />
                  <span className="bg-brand-gradient relative grid size-full place-items-center overflow-hidden rounded-full font-heading text-4xl font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_24px_48px_-20px_rgba(0,12,40,0.8)] ring-4 ring-white/30 sm:text-5xl">
                    <span className="absolute left-5 top-3 h-5 w-12 rounded-full bg-white/25" />
                    <span className="relative">{initials}</span>
                  </span>
                </div>

                <div className="flex min-w-0 flex-col gap-3">
                  <h1 className="break-words font-heading text-3xl font-bold leading-tight text-[#0A1838] sm:text-4xl lg:text-5xl">
                    {creator.displayName}
                  </h1>

                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4A5B7D]">
                    {creator.city && (
                      <>
                        <span className="flex items-center gap-1">
                          <MapPinIcon className="size-3.5" aria-hidden />
                          {creator.city}
                        </span>
                        <span aria-hidden>·</span>
                      </>
                    )}
                    <span>{creator.platforms.join(" · ") || "No connected accounts"}</span>
                    <span aria-hidden>·</span>
                    <span>Follower count synced via OAuth</span>
                  </p>

                  <ul className="flex flex-wrap items-center gap-2" aria-label="Tier, categories and preferences">
                    <li>
                      <TierBadge tier={creator.tier} showRange />
                    </li>
                    {creator.verifiedBadge && (
                      <li className="chip-glass normal-case tracking-normal">
                        <BadgeCheckIcon className="size-3.5 text-[#009EB7]" aria-hidden />
                        Verified Pro Creator
                      </li>
                    )}
                    {creator.categories.map((slug) => (
                      <li key={slug} className="chip-glass normal-case tracking-normal">
                        {categoryLabel(slug)}
                      </li>
                    ))}
                    {creator.barterOpen && (
                      <li className="chip-glass normal-case tracking-normal">
                        <HandshakeIcon className="size-3.5 text-[#009EB7]" aria-hidden />
                        Open to barter
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="glass flex w-full flex-col gap-3 rounded-3xl p-5 lg:max-w-sm">
                <p className="font-heading text-base font-semibold text-[#0A1838]">
                  Interested in working with {firstName}?
                </p>
                <SendProposalButton
                  creatorId={creator.id}
                  creatorName={creator.displayName}
                  creatorTier={creator.tier}
                  protectedCredits={flags.protectedCredits}
                  responseWindowHours={flags.responseWindowHours}
                />
                <p className="flex items-start gap-2 text-xs leading-relaxed text-[#4A5B7D]">
                  <CoinsIcon className="mt-0.5 size-3.5 shrink-0 text-[#009EB7]" aria-hidden />
                  {creditNote}
                </p>
              </div>
            </div>
          </div>

        </section>

        <div className="relative z-[2] mx-auto -mt-10 grid w-full max-w-6xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
          <div className="flex min-w-0 flex-col gap-6">
            <Reveal as="section" className="glass flex flex-col gap-3 rounded-3xl p-6 sm:p-8">
              <PanelHeading icon={<UserRoundIcon className="size-4" />}>About</PanelHeading>
              <p className="text-base leading-relaxed text-[#33476E]">
                {creator.bio || "This creator has not written a bio yet."}
              </p>
            </Reveal>

            <Reveal as="section" delay={0.05} className="glass flex flex-col gap-4 rounded-3xl p-6 sm:p-8">
              <PanelHeading icon={<UsersIcon className="size-4" />}>Audience</PanelHeading>
              <dl className="grid gap-3 sm:grid-cols-3">
                <Stat
                  icon={<UsersIcon className="size-4" />}
                  label="Total followers"
                  value={formatNumber(creator.followerCount)}
                  note={`${TIER_RANGES[creator.tier]} band`}
                  numeric
                />
                <Stat
                  icon={<TrendingUpIcon className="size-4" />}
                  label="Engagement rate"
                  value={`${creator.engagementRate}%`}
                  note="Last 30 posts"
                  numeric
                />
                <Stat
                  icon={<HandshakeIcon className="size-4" />}
                  label="Deal preference"
                  value={creator.barterOpen ? "Barter or paid" : "Paid only"}
                  note="Set by the creator"
                />
              </dl>
            </Reveal>

            {creator.portfolioUrls.length > 0 && (
              <Reveal as="section" delay={0.1} className="glass flex flex-col gap-4 rounded-3xl p-6 sm:p-8">
                <PanelHeading icon={<ImageIcon className="size-4" />}>Portfolio</PanelHeading>
                <div className="grid gap-4 sm:grid-cols-2">
                  {creator.portfolioUrls.map((url) => (
                    <div
                      key={url}
                      className="overflow-hidden rounded-2xl border border-white/90 bg-[#EAF3FF] shadow-[0_12px_32px_-20px_rgba(1,42,166,0.5)]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- portfolio URLs are creator-supplied and arbitrary-host; next/image would need a wildcard remote pattern */}
                      <img
                        src={url}
                        alt={`Work by ${creator.displayName}`}
                        loading="lazy"
                        width={800}
                        height={480}
                        className="aspect-[5/3] w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </Reveal>
            )}
          </div>

          <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
            <GatedContactCard creatorName={creator.displayName} contact={creator.contact} />

            <section aria-labelledby="next-steps-heading" className="glass flex flex-col gap-4 rounded-3xl p-5">
              <h2
                id="next-steps-heading"
                className="flex items-center gap-2 font-heading text-base font-bold text-[#0A1838]"
              >
                <span
                  aria-hidden
                  className="bg-brand-gradient grid size-8 place-items-center rounded-full text-white"
                >
                  <RouteIcon className="size-4" />
                </span>
                What happens next
              </h2>
              <ol className="relative flex flex-col gap-4">
                {/* Connector line joining the step nodes. */}
                <span
                  aria-hidden
                  className="absolute bottom-3 left-[13px] top-3 w-0.5 rounded-full bg-gradient-to-b from-[#005BD6] to-[#01CFF0] opacity-40"
                />
                {steps.map((line, index) => (
                  <li key={line} className="relative flex gap-3">
                    <span className="font-number grid size-7 shrink-0 place-items-center rounded-full border-2 border-white bg-[#EAF3FF] text-xs font-bold text-[#003C8E] shadow-[0_4px_12px_-6px_rgba(1,42,166,0.6)]">
                      {index + 1}
                    </span>
                    <span className="pt-0.5 text-sm leading-relaxed text-[#33476E]">{line}</span>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function PanelHeading({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-[#0A1838]">
      <span
        aria-hidden
        className="bg-brand-gradient grid size-8 place-items-center rounded-full text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
      >
        {icon}
      </span>
      {children}
    </h2>
  );
}

function Stat({
  icon,
  label,
  value,
  note,
  numeric = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  note: string;
  numeric?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-white/90 bg-white/65 p-4 shadow-[inset_0_1px_0_#fff]">
      <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#33476E]">
        <span className="text-[#005BD6]" aria-hidden>
          {icon}
        </span>
        {label}
      </dt>
      <dd
        className={
          numeric
            ? "font-number text-2xl font-bold text-[#0A1838]"
            : "font-heading text-xl font-bold text-[#0A1838]"
        }
      >
        {value}
      </dd>
      <dd className="text-xs text-[#33476E]">{note}</dd>
    </div>
  );
}
