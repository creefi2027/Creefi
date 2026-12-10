import { BorderBeam } from "@/components/magic/BorderBeam";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon, CalendarSyncIcon, CheckIcon, CoinsIcon, InfoIcon, XIcon } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { StatusBadge } from "@/components/creefi/StatusBadge";
import { PageHero } from "@/components/brand/PageHero";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { Reveal } from "@/components/brand/Reveal";
import { getFeatures, type FeatureFlags } from "@/lib/features";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Credit packs and monthly plans for brands. Creators pay nothing, ever. No commission on any deal.",
};

/*
 * Public pricing is deliberately static.
 *
 * The live catalogue sits behind a brand-authenticated endpoint, and the
 * signed-in storefront at /client/credits reads it. Fetching it here would mean
 * either exposing an admin-editable document to anonymous callers or rendering
 * a price that disagrees with checkout. These figures are the launch prices; the
 * signed-in page is always authoritative.
 */
const PACKS = [
  {
    name: "Starter",
    credits: 10,
    price: "₹1,178.82",
    base: "₹999 + 18% GST",
    perks: ["10 proposals", "Full directory access", "Masked chat on every accept"],
  },
  {
    name: "Growth",
    credits: 50,
    price: "₹4,718.82",
    base: "₹3,999 + 18% GST",
    perks: ["50 proposals", "Advanced filters", "Priority support"],
    popular: true,
  },
  {
    name: "Scale",
    credits: 150,
    price: "₹11,798.82",
    base: "₹9,999 + 18% GST",
    perks: ["150 proposals", "Advanced filters", "Featured placements"],
  },
];

const PLANS = [
  { name: "Starter", credits: 15, price: "₹1,532.82", base: "₹1,299 + GST" },
  { name: "Growth", credits: 60, price: "₹5,308.82", base: "₹4,499 + GST" },
  { name: "Scale", credits: 200, price: "₹14,158.82", base: "₹11,999 + GST" },
];

/** When a credit leaves the wallet depends on the protected-credits switch. */
function chargeRule(flags: FeatureFlags): string {
  return flags.protectedCredits
    ? `1 credit is reserved when you send a request and used only when the request is accepted (a counteroffer keeps it locked until you accept the new terms); if nobody accepts within ${flags.responseWindowHours} hours it returns to your balance (as credit, not cash).`
    : "One credit is charged each time you send a proposal, on send, whether the creator accepts or declines.";
}

function whatWeCharge(flags: FeatureFlags): string[] {
  return [
    flags.protectedCredits
      ? `One credit per proposal — reserved on send, used only once the request is accepted, within ${flags.responseWindowHours} hours`
      : "One credit each time a brand sends a proposal, charged on send",
    "Monthly subscription plans that bundle credits",
    "A flat convenience fee if both sides opt into escrow",
    "An optional verification fee for the Pro Creator badge",
  ];
}

const WHAT_WE_DONT = [
  "Any percentage of a deal you agree with a creator",
  "Anything at all from creators — joining, listing and replying are free",
  "A fee for accepting, declining, or chatting",
  "A charge to see a creator's masked profile",
];

function faq(flags: FeatureFlags) {
  return [
    {
      q: "What happens to my credit if the creator declines?",
      a: flags.protectedCredits
        ? `It returns to your balance. 1 credit is reserved when you send a request and used only when the request is accepted (a counteroffer keeps it locked until you accept the new terms); if nobody accepts within ${flags.responseWindowHours} hours it returns to your balance (as credit, not cash).`
        : "It is spent. The credit pays for the ask, not the outcome — it is charged the moment you send, before the creator has seen it. That is what keeps the toll enforceable and what keeps inboxes from filling with costless volume.",
    },
    {
      q: "Do credits expire?",
      a: "Credits bought in a pack do not expire. Credits granted by a monthly plan land at the start of each cycle and stack with whatever you already hold.",
    },
    {
      q: "Is GST included in the prices shown?",
      a: "The large figure includes 18% GST; the smaller line shows the base price. A GST invoice is issued automatically for every payment and appears in your credits page.",
    },
    {
      q: "Do creators ever pay?",
      a: "No. Creators never pay to join, list a profile, or apply to a proposal. The only optional creator-side cost is the Pro Creator verification fee, and the badge is not required to receive proposals.",
    },
    {
      q: "Can I pay a creator through Creefi?",
      a: "Optionally. Escrow is opt-in for both sides and carries a flat convenience fee that does not scale with the deal. Most deals settle off-platform, and the model assumes that.",
    },
  ];
}

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F8FF]";
const BTN_PRIMARY = cn(
  "btn-liquid inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold",
  FOCUS,
);
const BTN_SECONDARY = cn(
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#CCE1FE] bg-white/75 px-6 text-sm font-semibold text-[#003C8E] shadow-[inset_0_1px_0_#fff] transition-colors hover:border-[#99C4FF] hover:bg-white hover:text-[#005BD6]",
  FOCUS,
);

export default async function PricingPage() {
  const flags = await getFeatures();

  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="pricing"
          eyebrow="Pricing"
          title="Pay to ask. Never to close."
          description="Brands buy credits. One credit sends one proposal. Whatever you agree with a creator afterwards is yours — Creefi takes no cut of it."
          divider="liquid"
        />

        {/* Credit packs */}
        <section className="bg-mist py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Pay as you go"
              title="Credit packs"
              lead="No subscription needed. Buy what you need, when you need it."
            />

            <ul className="mt-12 grid gap-6 md:grid-cols-3 md:items-stretch">
              {PACKS.map((pack, index) => {
                const card = (
                  <article
                    className="glass glass-sheen flex h-full flex-col gap-6 rounded-3xl p-6 sm:p-7"
                  >
                    <header className="flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-heading text-xl font-bold text-[#0A1838]">{pack.name}</h3>
                        {pack.popular && <StatusBadge tone="info">Most chosen</StatusBadge>}
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-number text-4xl font-bold tracking-tight text-[#0A1838]">
                          {pack.price}
                        </span>
                        <span className="font-number text-xs text-[#33476E]">{pack.base}</span>
                      </div>
                      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#EAF3FF] px-3 py-1.5 text-sm font-semibold text-[#003C8E] ring-1 ring-inset ring-[#CCE1FE]">
                        <CoinsIcon className="size-4 text-[#005BD6]" aria-hidden />
                        <span className="font-number">{pack.credits} credits</span>
                      </span>
                    </header>

                    <ul className="flex flex-1 flex-col gap-2.5">
                      {pack.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2.5 text-sm text-[#33476E]">
                          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#CCF7FE] text-[#005766]">
                            <CheckIcon className="size-3.5" aria-hidden />
                          </span>
                          {perk}
                        </li>
                      ))}
                    </ul>

                    <Link href="/signup?role=brand" className={pack.popular ? BTN_PRIMARY : BTN_SECONDARY}>
                      Get started
                    </Link>
                  </article>
                );

                return (
                  <Reveal
                    as="li"
                    key={pack.name}
                    delay={Math.min(index * 0.06, 0.36)}
                  >
                    {pack.popular ? (
                      <div className="liquid-rim relative h-full rounded-3xl shadow-[0_28px_60px_-28px_rgba(0,91,214,0.55)] md:-translate-y-3">
                        {card}
                        <BorderBeam size={160} duration={9} borderWidth={2} />
                      </div>
                    ) : (
                      card
                    )}
                  </Reveal>
                );
              })}
            </ul>

            <Reveal delay={0.18}>
              <div className="glass mx-auto mt-10 flex max-w-3xl items-start gap-4 rounded-2xl p-5 sm:p-6">
                <span className="bg-brand-gradient grid size-10 shrink-0 place-items-center rounded-xl text-white">
                  <InfoIcon className="size-5" aria-hidden />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-heading text-base font-bold text-[#0A1838]">When a credit is used</h3>
                  <p className="text-sm leading-relaxed text-[#33476E]">{chargeRule(flags)}</p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Monthly plans */}
        <section className="bg-ice py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Subscriptions"
              title="Monthly plans"
              lead="Credits arrive each cycle and stack with any you already hold."
            />

            <ul className="mt-12 grid gap-6 md:grid-cols-3">
              {PLANS.map((plan, index) => (
                <Reveal as="li" key={plan.name} delay={Math.min(index * 0.06, 0.36)}>
                  <article className="glass glass-sheen flex h-full flex-col gap-6 rounded-3xl p-6 sm:p-7">
                    <header className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-xl bg-[#EAF3FF] text-[#005BD6] ring-1 ring-inset ring-[#CCE1FE]">
                          <CalendarSyncIcon className="size-5" aria-hidden />
                        </span>
                        <h3 className="font-heading text-xl font-bold text-[#0A1838]">{plan.name}</h3>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-number text-3xl font-bold tracking-tight text-[#0A1838]">
                          {plan.price}
                        </span>
                        <span className="text-xs text-[#33476E]">
                          <span className="font-number">{plan.base}</span> per month
                        </span>
                      </div>
                      <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#EAF3FF] px-3 py-1.5 text-sm font-semibold text-[#003C8E] ring-1 ring-inset ring-[#CCE1FE]">
                        <CoinsIcon className="size-4 text-[#005BD6]" aria-hidden />
                        <span>
                          <span className="font-number">{plan.credits} credits</span> monthly
                        </span>
                      </span>
                    </header>
                    <Link href="/signup?role=brand" className={cn(BTN_SECONDARY, "mt-auto")}>
                      Choose {plan.name}
                    </Link>
                  </article>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* Ocean band: what is and is not charged */}
        <section className="bg-hero band-card relative isolate overflow-hidden py-20 sm:py-28">
          <NetworkBackdrop className="opacity-40" />
          <span className="orb orb-cyan -right-20 top-10 size-[22rem]" aria-hidden />
          <span className="orb orb-blue -left-24 bottom-0 size-[20rem]" style={{ animationDelay: "-6s" }} aria-hidden />

          <div className="relative z-[2] mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              tone="dark"
              eyebrow="No commission"
              title="Where the money comes from"
            />

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <Reveal>
                <article className="glass glass-sheen h-full rounded-3xl p-6 sm:p-8">
                  <h3 className="flex items-center gap-3 font-heading text-lg font-bold text-[#0A1838]">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#EAF3FF]">
                      <CheckIcon className="size-5 text-[#009EB7]" aria-hidden />
                    </span>
                    What Creefi charges for
                  </h3>
                  <ul className="mt-6 flex flex-col gap-3.5">
                    {whatWeCharge(flags).map((item) => (
                      <li key={item} className="flex gap-3 text-sm leading-relaxed text-[#4A5B7D]">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-[#009EB7]" aria-hidden />
                        <span>
                          <span className="sr-only">Charged: </span>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>

              <Reveal delay={0.06}>
                <article className="glass glass-sheen h-full rounded-3xl p-6 sm:p-8">
                  <h3 className="flex items-center gap-3 font-heading text-lg font-bold text-[#0A1838]">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#EAF3FF]">
                      <XIcon className="size-5 text-[#5B6B8C]" aria-hidden />
                    </span>
                    What it never charges for
                  </h3>
                  <ul className="mt-6 flex flex-col gap-3.5">
                    {WHAT_WE_DONT.map((item) => (
                      <li key={item} className="flex gap-3 text-sm leading-relaxed text-[#4A5B7D]">
                        <XIcon className="mt-0.5 size-4 shrink-0 text-[#5B6B8C]" aria-hidden />
                        <span>
                          <span className="sr-only">Never charged: </span>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            </div>
          </div>

        </section>

        {/* FAQ */}
        <section className="bg-mist py-16 sm:py-20">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="FAQ" title="Questions about money" />

            <Reveal delay={0.06}>
              <div className="glass mt-10 rounded-3xl px-5 py-2 sm:px-8">
                <Accordion type="single" collapsible>
                  {faq(flags).map((item) => (
                    <AccordionItem key={item.q} value={item.q} className="border-[#D6E4FA]">
                      <AccordionTrigger className="min-h-11 py-4 text-left font-heading text-base font-semibold text-[#0A1838] hover:no-underline hover:text-[#005BD6]">
                        {item.q}
                      </AccordionTrigger>
                      <AccordionContent className="pb-4 text-sm leading-relaxed text-[#33476E]">
                        {item.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </Reveal>

            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/signup?role=brand" className={cn(BTN_PRIMARY, "w-auto")}>
                Create a brand account
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              <Link href="/how-it-works" className={cn(BTN_SECONDARY, "w-auto")}>
                How it works
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
