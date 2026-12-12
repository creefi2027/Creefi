import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BabyIcon,
  BadgeCheckIcon,
  BriefcaseIcon,
  CircleCheckIcon,
  CoinsIcon,
  DumbbellIcon,
  EyeIcon,
  Gamepad2Icon,
  GraduationCapIcon,
  IndianRupeeIcon,
  LanguagesIcon,
  LaughIcon,
  LockIcon,
  LockKeyholeIcon,
  MapPinIcon,
  MessagesSquareIcon,
  PlaneIcon,
  SearchIcon,
  ShirtIcon,
  SmartphoneIcon,
  SparklesIcon,
  UserRoundCheckIcon,
  UsersRoundIcon,
  UtensilsIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { CreatorCard } from "@/components/creators/CreatorCard";
import { TierBadge } from "@/components/creefi/TierBadge";
import { HeroOrbit } from "@/components/brand/HeroOrbit";
import { GlassChannel } from "@/components/brand/GlassChannel";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { Reveal } from "@/components/brand/Reveal";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { CATEGORY_PHOTOS, PHOTOS } from "@/lib/photos";
import { PhotoFrame } from "@/components/brand/PhotoFrame";
import { ConnectBeams } from "@/components/magic/ConnectBeams";
import { ContactIllo, NicheIllo, TierIllo } from "@/components/home/TermsIllos";
import { Marquee } from "@/components/magic/Marquee";
import { CATEGORY_LABELS, TIER_RANGES, type Tier } from "@/lib/creatorsData";
import { fetchCreators } from "@/lib/api";
import { getFeatures } from "@/lib/features";
import { formatNumber } from "@/lib/utils";

const TIERS: Tier[] = ["nano", "micro", "mid", "macro", "mega"];
const POPULAR = ["food-restaurants", "fashion-beauty", "tech-gadgets", "regional-vernacular"];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "food-restaurants": UtensilsIcon,
  "fashion-beauty": ShirtIcon,
  travel: PlaneIcon,
  "fitness-health": DumbbellIcon,
  "tech-gadgets": SmartphoneIcon,
  finance: WalletIcon,
  "comedy-entertainment": LaughIcon,
  gaming: Gamepad2Icon,
  "parenting-family": BabyIcon,
  education: GraduationCapIcon,
  "regional-vernacular": LanguagesIcon,
  "b2b-professional": BriefcaseIcon,
};

export default async function HomePage() {
  /*
   * Featured strip asks for nano creators explicitly — the claim is that small
   * creators get surfaced. A landing page must not fail because the API is
   * briefly down, so errors degrade to an empty strip.
   */
  const [featured, flags, creatorTotal] = await Promise.all([
    fetchCreators({ tier: "nano", limit: 3, sort: "engagement" })
      .then((data) => data.creators)
      .catch(() => []),
    getFeatures(),
    fetchCreators({ limit: 1 })
      .then((data) => data.total)
      .catch(() => null),
  ]);
  const spotlight = featured[0];
  // Illustration only (aria-hidden). With no live creator it shows a neutral placeholder, never an invented person.
  const spotlightName = spotlight?.displayName ?? "Your next creator";

  // Copy follows the live platform rules, so the page never promises something the API does not do.
  const creditRule = flags.protectedCredits
    ? `One credit is reserved when you send a request. It stays locked and is used only when the request is accepted — a counter keeps it locked until you agree. If nothing is accepted in ${flags.responseWindowHours} hours, it comes back to you.`
    : "Send a brief to a specific creator for one credit, charged on send — before any contact exists.";

  const POLICY = [
    { value: "0%", label: "Commission on your deals", icon: IndianRupeeIcon },
    { value: "1", label: flags.protectedCredits ? "Credit per request, only if they say yes" : "Credit per proposal sent", icon: CoinsIcon },
    { value: "₹0", label: "Cost for creators, always", icon: UsersRoundIcon },
    { value: "100%", label: "Creator control over contact", icon: LockKeyholeIcon },
  ];

  const ASSURANCES = [
    "0% commission on deals",
    "Contact released only by the creator",
    "Tiers synced from real follower data",
    "GST invoice on every purchase",
    "Consent recorded under the DPDP Act",
    "Pro Creator verification",
    "Free for creators, always",
  ];

  const FAQ = [
    {
      q: "Do creators pay anything?",
      a: "No. Creators never pay to join, list a profile, or reply to a request. The cost sits entirely on the brand side, at the moment a brand asks to talk to a specific creator.",
    },
    {
      q: "Does Creefi take a cut of my deal?",
      a: "No. There is no commission on your deal. Once you connect, what you agree is between you and the creator. Creefi is paid only for the introduction.",
    },
    {
      q: flags.protectedCredits ? "What if the creator never replies?" : "What stops brands from spamming creators?",
      a: flags.protectedCredits
        ? `Then you are not charged. A reserved credit returns to your balance if the creator declines, does not reply within ${flags.responseWindowHours} hours, or you withdraw the request. Returned credits are credit, not cash.`
        : "Every proposal costs a credit, so volume has a real price, and sends are rate-limited per brand on top of that.",
    },
    {
      q: "What happens to my data?",
      a: "Consent is captured at signup and stored, purpose-limited to matchmaking. Contact details are a gated field set that never appears in search results or public profiles.",
    },
  ];

  const cardHover =
    "transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B9D3FB] hover:shadow-[0_16px_32px_-20px_rgba(1,42,166,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BD6] motion-reduce:transition-none motion-reduce:hover:translate-y-0";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader />

      <main id="main" className="flex-1">
        {/* ============================================================ hero */}
        <section className="bg-sky hero-band -mt-[76px] overflow-hidden pt-[76px]">
          <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-4 pt-10 sm:px-6 lg:grid-cols-[1.35fr_1fr] lg:gap-4 lg:px-8 lg:pt-14">
            <div className="flex flex-col items-start gap-7">
              <Reveal mode="load">
                <span className="chip-glass">
                  <SparklesIcon className="size-3.5" aria-hidden />
                  Built for nano &amp; micro creators first
                </span>
              </Reveal>

              <Reveal mode="load" delay={0.05}>
                <h1 className="text-ink text-[2.9rem] font-bold leading-[0.98] tracking-[-0.045em] sm:text-[4.1rem] lg:text-[3.2rem] xl:text-[4rem]">
                  Find the creator.
                  <br />
                  <span className="bg-gradient-to-r from-[#005BD6] via-[#1E7EFF] to-[#00A6C4] bg-clip-text text-transparent">
                    They decide the rest.
                  </span>
                </h1>
              </Reveal>

              <Reveal mode="load" delay={0.1}>
                <p className="max-w-xl text-lg leading-relaxed text-[#46587d] sm:text-xl">
                  India&apos;s creator marketplace for brands that can&apos;t afford an agency. Search by follower
                  tier and niche, send a brief, and let the creator decide when to share contact.
                </p>
              </Reveal>

              <Reveal mode="load" delay={0.15} className="w-full max-w-xl">
                <form
                  action="/directory"
                  role="search"
                  className="flex items-center gap-2 rounded-2xl border border-[#dfe7f4] bg-white p-2 shadow-[0_24px_50px_-28px_rgba(11,31,82,0.55)]"
                >
                  <label htmlFor="hero-search" className="sr-only">
                    Search creators by name, niche or city
                  </label>
                  <SearchIcon className="ml-3 size-5 shrink-0 text-[#5B6B8C]" aria-hidden />
                  <input
                    id="hero-search"
                    name="q"
                    type="search"
                    placeholder="Try 'food creator in Kolkata'"
                    className="h-12 w-full min-w-0 bg-transparent text-base text-[#0A1838] outline-none placeholder:text-[#8595B3]"
                  />
                  <button type="submit" className="btn-navy h-12 shrink-0 cursor-pointer px-4 text-sm sm:px-6">
                    <span className="sr-only sm:not-sr-only">Search</span>
                    <ArrowRightIcon className="size-4" aria-hidden />
                  </button>
                </form>
              </Reveal>

              <Reveal mode="load" delay={0.2}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[#46587d]">Popular:</span>
                  {POPULAR.map((slug) => (
                    <Link
                      key={slug}
                      href={`/directory?category=${slug}`}
                      className="inline-flex h-9 items-center rounded-full border border-[#d6e1f3] bg-white/75 px-3.5 text-xs font-semibold text-[var(--ink-navy)] backdrop-blur transition-colors hover:border-[var(--ink-navy)] hover:bg-white"
                    >
                      {CATEGORY_LABELS[slug]}
                    </Link>
                  ))}
                </div>
              </Reveal>

              <Reveal mode="load" delay={0.25}>
                <div className="flex flex-wrap gap-3">
                  <Link href="/directory" className="btn-navy h-[3.25rem] px-7 text-base">
                    Find creators
                  </Link>
                  <Link href="/signup" className="btn-outline-navy h-[3.25rem] px-7 text-base">
                    Join as a creator
                  </Link>
                </div>
              </Reveal>
            </div>

            {/* Art: the glass channel hub, with the product's two key states floating on it. */}
            <Reveal mode="load" delay={0.1} className="relative mx-auto w-full max-w-[620px]">
              <div aria-hidden className="relative">
                <GlassChannel className="w-full" />

                <div className="glass-soft anim-float absolute right-0 top-[2%] flex items-center gap-3 rounded-2xl px-4 py-3">
                  <span className="grid size-9 place-items-center rounded-full bg-[#E7F8EE] text-[#067647]">
                    <MessagesSquareIcon className="size-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0A1838]">Brief accepted</p>
                    <p className="text-xs text-[#5B6B8C]">Private chat is open</p>
                  </div>
                </div>

                <div className="glass-soft relative z-[2] mx-auto -mt-[10%] w-[min(20rem,94%)] rounded-3xl p-4 sm:absolute sm:bottom-[3%] sm:left-0 sm:mx-0 sm:mt-0 sm:w-[min(19rem,68%)] sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#005BD6] to-[#01CFF0] text-sm font-semibold text-white">
                      {spotlightName
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-[#0A1838]">
                        {spotlightName}
                        {spotlight?.verifiedBadge && <BadgeCheckIcon className="size-4 shrink-0 text-[#005BD6]" />}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-[#5B6B8C]">
                        <MapPinIcon className="size-3" />
                        {spotlight?.city ?? "Your city"}
                      </p>
                    </div>
                    <TierBadge tier={spotlight?.tier ?? "nano"} />
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-2xl border border-dashed border-[#CCE1FE] px-3 py-2.5">
                    <span className="flex items-center gap-2 text-xs text-[#33476E]">
                      <LockKeyholeIcon className="size-3.5 text-[#005BD6]" />
                      Phone · Email · Handle
                    </span>
                    <span className="rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[0.7rem] font-semibold text-[#003C8E]">Gated</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Stats row along the mist floor. */}
          <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4">
                {POLICY.map((stat) => (
                  <div key={stat.label} className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-[var(--ink-navy)] shadow-[0_10px_20px_-14px_rgba(11,31,82,0.5)]">
                      <stat.icon className="size-5" aria-hidden />
                    </span>
                    <div className="flex flex-col">
                      <dd className="font-number order-1 text-2xl font-bold tracking-tight text-[var(--ink-navy)]">
                        {stat.value}
                      </dd>
                      <dt className="order-2 text-xs text-[#5B6B8C]">{stat.label}</dt>
                    </div>
                  </div>
                ))}
              </dl>
              {creatorTotal !== null && creatorTotal > 0 && (
                <Link
                  href="/directory"
                  className="group flex items-center gap-3 self-start rounded-2xl border border-[#dfe7f4] bg-white/80 px-4 py-3 backdrop-blur transition-colors hover:border-[var(--ink-navy)] lg:self-auto"
                >
                  <span className="relative flex size-2.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#12B76A] opacity-60 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-[#12B76A]" />
                  </span>
                  <span className="text-sm text-[#46587d]">
                    <span className="font-number font-bold text-[var(--ink-navy)]">{formatNumber(creatorTotal)}</span>{" "}
                    creators listed now
                  </span>
                  <ArrowRightIcon className="size-4 text-[var(--ink-navy)] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* ======================================================= categories */}
        <section className="bg-white py-20 sm:py-24" aria-labelledby="cat-heading">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                align="left"
                eyebrow="Explore"
                title={<span id="cat-heading">Creators for every niche</span>}
                lead="Twelve categories, five tiers, any city. Browsing is free and needs no account."
              />
              <Link
                href="/directory"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#005BD6] hover:text-[#004EB7]"
              >
                View the directory <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </div>

            <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {Object.entries(CATEGORY_LABELS).map(([slug, label], i) => {
                const Icon = CATEGORY_ICONS[slug] ?? SparklesIcon;
                const photo = CATEGORY_PHOTOS[slug];
                return (
                  <Reveal as="li" key={slug} delay={Math.min(i * 0.03, 0.3)}>
                    <Link
                      href={`/directory?category=${slug}`}
                      className="cat-photo group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#0A1838] sm:aspect-[5/4]"
                    >
                      {photo && (
                        <Image
                          src={photo.src}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw"
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06] motion-reduce:transition-none"
                          style={{ objectPosition: photo.focus ?? "50% 50%" }}
                        />
                      )}
                      <span
                        aria-hidden
                        className="absolute inset-0 bg-gradient-to-t from-[#06163F]/90 via-[#06163F]/25 to-transparent"
                      />
                      <span
                        aria-hidden
                        className="absolute right-3 top-3 grid size-9 place-items-center rounded-full border border-white/40 bg-white/20 text-white backdrop-blur-md transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      >
                        <ArrowUpRightIcon className="size-4" />
                      </span>
                      <span className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 rounded-xl border border-white/25 bg-white/15 p-2 pr-3 text-white backdrop-blur-md">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-[#005BD6]">
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="text-[13px] font-semibold leading-tight sm:text-sm">{label}</span>
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>

        {/* =========================================== hire on your terms */}
        <section className="bg-white py-20 sm:py-24" aria-labelledby="terms-heading">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
              <h2 id="terms-heading" className="text-ink text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
                Hire on your terms
              </h2>
              <p className="text-lg text-[#5B6B8C]">Tiers, niches and contact, all decided by real data and real consent.</p>
            </div>

            <div className="mt-14 grid gap-5 md:grid-cols-3">
              <Reveal className="illo-card">
                <TierIllo />
                <div className="flex flex-col gap-1.5 p-6">
                  <h3 className="text-ink text-lg font-semibold">Five tiers, synced.</h3>
                  <p className="text-sm leading-relaxed text-[#5B6B8C]">
                    Nano to mega, calculated from OAuth-synced follower counts on a schedule. A creator can never
                    set their own tier.
                  </p>
                </div>
              </Reveal>

              <Reveal className="illo-card" delay={0.08}>
                <NicheIllo />
                <div className="flex flex-col gap-1.5 p-6">
                  <h3 className="text-ink text-lg font-semibold">
                    {Object.keys(CATEGORY_LABELS).length} niches, any city.
                  </h3>
                  <p className="text-sm leading-relaxed text-[#5B6B8C]">
                    From food in Kolkata to tech in Siliguri. Each creator picks up to three categories, so search
                    stays honest.
                  </p>
                </div>
              </Reveal>

              <Reveal className="illo-card" delay={0.16}>
                <ContactIllo />
                <div className="flex flex-col gap-1.5 p-6">
                  <h3 className="text-ink text-lg font-semibold">Contact, their way.</h3>
                  <p className="text-sm leading-relaxed text-[#5B6B8C]">
                    Phone, email, both or neither, chosen per conversation by the creator, and revocable. No brand or
                    admin can unlock it.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ================================================ how it works */}
        <section className="bg-white pb-20 sm:pb-24" aria-labelledby="steps-heading">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 id="steps-heading" className="text-ink text-center text-4xl font-bold tracking-[-0.035em] sm:text-5xl">
              How it works
            </h2>
            <div className="mt-14 grid gap-5 lg:grid-cols-3">
              <Reveal className="flex flex-col rounded-[2rem] bg-[#f6f8fc] p-7 sm:p-9">
                <p className="text-lg font-medium text-[#8a97b3]">
                  <span className="font-number mr-3">01</span>Getting started
                </p>
                <h3 className="text-ink mt-4 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Find your creator</h3>
                <p className="mt-4 text-[15px] leading-relaxed text-[#5B6B8C]">
                  Filter by tier, niche, city and barter. Every profile is masked, so you judge fit on the numbers.
                </p>
                <ol className="mt-8 flex flex-col">
                  {["Search by tier and niche", "Open a masked profile"].map((t, i) => (
                    <li key={t} className="flex flex-col">
                      <span className="step-pill">
                        <span className="step-num">{i + 1}</span>
                        {t}
                      </span>
                      <span className="ml-[2.1rem] h-4 border-l border-dashed border-[#c9d3e6]" aria-hidden />
                    </li>
                  ))}
                  <li>
                    <Link href="/directory" className="step-pill justify-between" data-active="true">
                      <span className="flex items-center gap-[0.9rem]">
                        <span className="step-num">3</span>
                        Send a brief
                      </span>
                      <ArrowRightIcon className="size-5" aria-hidden />
                    </Link>
                  </li>
                </ol>
                <p className="mt-auto border-t border-[#e3e8f2] pt-6 text-center text-sm text-[#5B6B8C] [margin-top:2.5rem]">
                  Browsing is free and needs no account.
                </p>
              </Reveal>

              <Reveal className="flex flex-col rounded-[2rem] bg-[#f6f8fc] p-7 sm:p-9" delay={0.08}>
                <p className="text-lg font-medium text-[#8a97b3]">
                  <span className="font-number mr-3">02</span>Their decision
                </p>
                <h3 className="text-ink mt-4 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">They reply, free</h3>
                <p className="mt-4 text-[15px] leading-relaxed text-[#5B6B8C]">
                  The creator reads your brief and answers on their own time. Replying never costs them anything.
                </p>
                <ul className="mt-8 flex flex-col gap-3">
                  {[
                    "Accept the brief",
                    ...(flags.protectedCredits ? ["Counter with terms"] : []),
                    "Decline at no cost",
                    "Chat opens on accept",
                  ].map((t) => (
                    <li key={t} className="step-pill justify-between">
                      {t}
                      <CircleCheckIcon className="size-6 fill-[#12B76A] text-white" aria-hidden />
                    </li>
                  ))}
                </ul>
                <p className="mt-auto border-t border-[#e3e8f2] pt-6 text-center text-sm text-[#5B6B8C] [margin-top:2.5rem]">
                  {creditRule}
                </p>
              </Reveal>

              <Reveal className="flex flex-col rounded-[2rem] bg-[#f6f8fc] p-7 sm:p-9" delay={0.16}>
                <p className="text-lg font-medium text-[#8a97b3]">
                  <span className="font-number mr-3">03</span>Connect
                </p>
                <h3 className="text-ink mt-4 text-3xl font-bold tracking-[-0.03em] sm:text-4xl">Keep every rupee</h3>
                <p className="mt-4 text-[15px] leading-relaxed text-[#5B6B8C]">
                  Agree the deal directly. Creefi is paid for the introduction only, never a percentage of what you
                  close.
                </p>
                <div className="mt-10 flex flex-1 items-center justify-center px-2 pb-4">
                  <div className="card-3d w-full max-w-xs px-6 py-8 text-center">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Creefi</p>
                    <p className="font-number mt-2 text-6xl font-bold tracking-tight">0%</p>
                    <p className="mt-3 inline-block rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-semibold">
                      Commission on your deal
                    </p>
                  </div>
                </div>
                <p className="mt-auto border-t border-[#e3e8f2] pt-6 text-center text-sm text-[#5B6B8C] [margin-top:2.5rem]">
                  Creators share phone, email, both or neither, and can revoke it.
                </p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ============================================= how it works (navy) */}
        <section className="bg-hero band-card relative isolate overflow-hidden py-20 sm:py-24 lg:py-28" aria-labelledby="how-heading">
          <NetworkBackdrop className="opacity-25" />
          <HeroOrbit className="-right-72 -top-40 hidden size-[640px] opacity-30 lg:block" />
          <div className="relative z-[2] mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
            <Reveal>
              <ConnectBeams
                protectedCredits={flags.protectedCredits}
                responseWindowHours={flags.responseWindowHours}
                header={
                  <SectionHeading
                    align="left"
                    eyebrow="Under the hood"
                    title={<span id="how-heading">The channel, end to end</span>}
                    lead="The creator stays in control at every step. The brand only pays to start a conversation."
                  />
                }
                footer={
                  <Link
                    href="/how-it-works"
                    className="btn-quiet inline-flex h-11 items-center gap-2 self-start rounded-xl px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
                  >
                    See the full flow <ArrowRightIcon className="size-4" aria-hidden />
                  </Link>
                }
              />
            </Reveal>
          </div>
        </section>

        {/* ================================================ the rule (white) */}
        <section className="bg-white py-20 sm:py-28">
          <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
            <Reveal className="flex flex-col gap-6">
              <SectionHeading
                align="left"
                eyebrow="The confidentiality rule"
                title={<>A creator&apos;s phone number is not a search result</>}
                lead="Most directories sell you a contact list. On Creefi, contact details are a gated field set held behind an explicit grant from the creator. With no grant there is nothing to reveal: not a blurred preview, not a partial number."
              />
              <ul className="flex flex-col gap-3">
                {[
                  "Creators share phone without email, or neither. It is a list, not a switch.",
                  "Connecting opens a chat. It does not open contact.",
                  flags.autoShare
                    ? "Auto-share is opt-in, and only nano and micro creators can turn it on."
                    : "Nothing is ever shared automatically, whatever the creator's size.",
                  "A creator can revoke access after giving it.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-[#005BD6]" aria-hidden />
                    <span className="text-[15px] leading-relaxed text-[#0A1838]">{line}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/trust"
                className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#005BD6] hover:text-[#004EB7]"
              >
                Read the trust &amp; safety policy <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="rounded-3xl border border-[#E4E8EF] bg-[#F5F7FA] p-3 sm:p-4">
                <div className="rounded-[1.25rem] border border-[#E4E8EF] bg-white p-6 shadow-[0_20px_50px_-30px_rgba(16,24,40,0.3)] sm:p-8">
                  <div className="mb-5 flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#EEF4FF]">
                      <EyeIcon className="size-5 text-[#005BD6]" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold text-[#0A1838]">What a brand sees before a grant</h3>
                      <p className="text-sm text-[#5B6B8C]">Everything needed to judge fit, nothing that reaches the creator.</p>
                    </div>
                  </div>
                  <ul className="divide-y divide-[#EEF1F5] rounded-2xl border border-[#E4E8EF]">
                    {[
                      { label: "Display name, bio, portfolio", shown: true },
                      { label: "Tier, follower count, engagement", shown: true },
                      { label: "Categories, city, barter status", shown: true },
                      { label: "Exact @handle", shown: false },
                      { label: "Phone number", shown: false },
                      { label: "Email address", shown: false },
                      { label: "Payout / bank details", shown: false },
                    ].map((row) => (
                      <li key={row.label} className="flex items-center justify-between gap-3 px-4 py-3">
                        <span className="text-sm text-[#0A1838]">{row.label}</span>
                        {row.shown ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2.5 py-1 text-xs font-semibold text-[#067647]">
                            <EyeIcon className="size-3" aria-hidden /> Visible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2.5 py-1 text-xs font-semibold text-[#003C8E]">
                            <LockIcon className="size-3" aria-hidden /> Gated
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ============================================== assurance ticker */}
        <section aria-label="Creefi commitments" className="bg-hero band-card relative isolate my-6 overflow-hidden py-5">
          <div className="relative z-[2] mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <Marquee label="Creefi commitments" speed={50} items={ASSURANCES.map((label) => ({ label }))} />
          </div>
        </section>

        {/* ================================================== tiers + featured (grey) */}
        <section className="bg-band py-20 sm:py-24">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Discover"
              title="Browse by tier, then by niche"
              lead="Tier and category are independent filters. A nano food creator in Howrah and a mega travel creator in Delhi are different products."
            />
            <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {TIERS.map((tier, i) => (
                <Reveal key={tier} delay={i * 0.05}>
                  <Link
                    href={`/directory?tier=${tier}`}
                    className={`group flex h-full flex-col gap-3 rounded-2xl border border-[#E4E8EF] bg-white p-5 ${cardHover}`}
                  >
                    <TierBadge tier={tier} className="w-fit" />
                    <span className="font-number text-lg font-semibold text-[#0A1838]">{TIER_RANGES[tier]}</span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-[#005BD6]">
                      Browse <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>

            <div className="mt-20 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading
                align="left"
                eyebrow="Small creators, surfaced"
                title="Nano creators with real engagement"
                lead="Ranking gives smaller creators a fair shot instead of burying them under follower counts."
              />
              <Link
                href="/directory?tier=nano"
                className="btn-liquid inline-flex h-11 shrink-0 items-center gap-2 rounded-xl px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0]"
              >
                All nano creators <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </div>

            {featured.length > 0 ? (
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((creator, i) => (
                  <Reveal key={creator.id} delay={i * 0.07}>
                    <CreatorCard creator={creator} />
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="mt-10 flex flex-col items-center gap-3 rounded-3xl border border-[#E4E8EF] bg-white px-6 py-14 text-center">
                <UsersRoundIcon className="size-8 text-[#005BD6]" aria-hidden />
                <p className="text-lg font-semibold text-[#0A1838]">The directory is loading up</p>
                <p className="max-w-md text-sm text-[#5B6B8C]">New creators are joining. Browse everyone who is listed so far.</p>
                <Link href="/directory" className="btn-liquid mt-2 inline-flex h-11 items-center rounded-xl px-5 text-sm font-semibold">
                  Open the directory
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* ===================================================== FAQ (white) */}
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
            <SectionHeading
              align="left"
              eyebrow="Questions"
              title="The short answers"
              lead={
                <>
                  Anything else?{" "}
                  <Link href="/contact" className="font-semibold text-[#005BD6] hover:underline">
                    Talk to a person
                  </Link>
                  .
                </>
              }
            />
            <Reveal>
              <Accordion type="single" collapsible className="border-t border-[#E4E8EF]">
                {FAQ.map((item) => (
                  <AccordionItem key={item.q} value={item.q} className="border-[#E4E8EF]">
                    <AccordionTrigger className="py-6 text-left text-base font-semibold text-[#0A1838] hover:no-underline">
                      {item.q}
                    </AccordionTrigger>
                    <AccordionContent className="pb-6 text-[15px] leading-relaxed text-[#4A5B7D]">{item.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>

        {/* ================================================== dual CTA */}
        <section className="bg-white pb-20 sm:pb-24">
          <div className="mx-auto grid w-full max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <Reveal>
              <div className="bg-hero relative isolate flex h-full flex-col gap-5 overflow-hidden rounded-[2rem] p-8 sm:p-10">
                <HeroOrbit className="-right-40 -top-40 size-[420px] opacity-60" />
                <PhotoFrame
                  photo={PHOTOS.brandMerchant}
                  sizes="(min-width: 1024px) 560px, 92vw"
                  className="relative z-[2] aspect-[16/9] border border-white/15"
                  chips={[
                    {
                      icon: MessagesSquareIcon,
                      label: "Brief sent",
                      sub: flags.protectedCredits ? "1 credit reserved" : "1 credit",
                      at: "top-left",
                    },
                    {
                      icon: CircleCheckIcon,
                      label: flags.protectedCredits ? "Charged only on a yes" : "No cut of the deal",
                      at: "bottom-right",
                      tone: "navy",
                    },
                  ]}
                />
                <span className="chip-glass relative z-[2] w-fit">For brands</span>
                <h2 className="relative z-[2] text-3xl font-semibold tracking-[-0.03em] text-white">
                  Reach creators your audience already trusts
                </h2>
                <p className="relative z-[2] max-w-md text-[#C3D2EE]">
                  {flags.protectedCredits
                    ? "Pay only when a creator says yes. No agency retainer, no commission."
                    : "One credit per proposal. No agency retainer, no commission."}
                </p>
                <div className="relative z-[2] mt-auto flex flex-wrap gap-3">
                  <Link href="/signup?role=brand" className="btn-liquid inline-flex h-11 items-center rounded-xl px-5 text-sm font-semibold">
                    Start as a brand
                  </Link>
                  <Link href="/pricing" className="btn-quiet inline-flex h-11 items-center rounded-xl px-5 text-sm font-semibold">
                    See pricing
                  </Link>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.08}>
              <div className="bg-tint relative flex h-full flex-col gap-5 overflow-hidden rounded-[2rem] border border-[#DBE6FB] p-8 sm:p-10">
                <PhotoFrame
                  photo={PHOTOS.creatorRinglight}
                  sizes="(min-width: 1024px) 560px, 92vw"
                  className="aspect-[16/9] border border-[#DBE6FB]"
                  chips={[
                    { icon: LockIcon, label: "Phone · Email · Handle", sub: "Private until you share", at: "bottom-left" },
                    { icon: UserRoundCheckIcon, label: "Replying is free", at: "top-right", tone: "navy" },
                  ]}
                />
                <span className="chip-glass w-fit">For creators</span>
                <h2 className="text-3xl font-semibold tracking-[-0.03em] text-[#0A1838]">Free to join. You decide what you share.</h2>
                <p className="max-w-md text-[#4A5B7D]">
                  List your profile, receive briefs, and reply for free. Your contact details stay private until you choose.
                </p>
                <div className="mt-auto flex flex-wrap gap-3">
                  <Link href="/signup" className="btn-liquid inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
                    <UserRoundCheckIcon className="size-4" aria-hidden /> Join as a creator
                  </Link>
                  <Link href="/trust" className="btn-quiet inline-flex h-11 items-center rounded-xl px-5 text-sm font-semibold">
                    How contact control works
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
