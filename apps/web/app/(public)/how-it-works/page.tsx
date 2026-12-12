import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRightIcon,
  CoinsIcon,
  LockIcon,
  MessagesSquareIcon,
  SearchIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  type LucideIcon,
  CircleCheckIcon,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/brand/PageHero";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { PHOTOS } from "@/lib/photos";
import { PhotoFrame } from "@/components/brand/PhotoFrame";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { ConnectorScene } from "@/components/brand/ConnectorScene";
import { Reveal } from "@/components/brand/Reveal";
import { getFeatures, type FeatureFlags } from "@/lib/features";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "Brands spend a credit to send a proposal. Creators accept, decline, or reach out first. Contact details move only when the creator decides.",
};

type Step = { icon: LucideIcon; title: string; body: string };

/*
 * Brand steps depend on two platform switches: when the credit is taken
 * (protectedCredits) and whether auto-share exists at all (autoShare). The
 * API is the authority; these flags only keep the copy truthful.
 */
function brandSteps(flags: FeatureFlags): Step[] {
  return [
    {
      icon: SearchIcon,
      title: "Search the directory",
      body: "Filter by follower tier, category, city and barter preference. Browsing is free and needs no account. Every profile is masked — you can judge fit without any way to reach them off-platform.",
    },
    {
      icon: CoinsIcon,
      title: flags.protectedCredits ? "Reserve one credit to propose" : "Spend one credit to propose",
      body: flags.protectedCredits
        ? `Write a brief and send it to one specific creator. 1 credit is reserved when you send a request and used only when the request is accepted (a counteroffer keeps it locked until you accept the new terms); if nobody accepts within ${flags.responseWindowHours} hours it returns to your balance (as credit, not cash).`
        : "Write a brief and send it to one specific creator. The credit is charged on send, whether they accept or decline. That is deliberate: it is the only toll on the platform, and it lands before any contact exists.",
    },
    {
      icon: MessagesSquareIcon,
      title: "They accept, chat opens",
      body: "Acceptance unlocks a masked in-platform chat between the two of you. It does not unlock contact details. A pending or declined proposal never opens a conversation.",
    },
    {
      icon: ShareIcon,
      title: "They release contact, if they choose",
      body: flags.autoShare
        ? "The creator decides whether to share a phone number, an email, both, or neither — and can revoke access afterwards. Nano and micro creators may opt into auto-share on accept; larger accounts are always manual."
        : "The creator decides whether to share a phone number, an email, both, or neither — and can revoke access afterwards. Contact is never shared automatically — creators share chosen fields per conversation and can revoke access.",
    },
  ];
}

const CREATOR_STEPS: Step[] = [
  {
    icon: SparklesIcon,
    title: "List free, forever",
    body: "Creators never pay to join, list a profile, or reply to a proposal. The cost sits entirely on the brand side, at the moment a brand asks to talk to you.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Connect an account, get a tier",
    body: "Your tier comes from OAuth-synced follower counts, not from anything you type. It is recalculated on a schedule, so it stays honest as you grow.",
  },
  {
    icon: MessagesSquareIcon,
    title: "Reply on your terms",
    body: "Accept, decline, or ignore. Declining costs you nothing and the brand cannot message you. You can also reach out to a brand first, which opens a chat without revealing anything.",
  },
  {
    icon: LockIcon,
    title: "Hold your details back",
    body: "Your phone, email and exact handle are a gated set. They never appear in the directory, in search, or in a brand's dashboard until you release them.",
  },
];

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F8FF]";

/**
 * Zig-zag timeline: cards alternate either side of a dashed connector (the
 * mark's channel), each joined by a numbered node. On small screens the line
 * runs down the left edge and every card sits to its right.
 */
function Timeline({ steps, label }: { steps: Step[]; label: string }) {
  return (
    <ol aria-label={label} className="relative mx-auto mt-12 flex max-w-5xl flex-col gap-6 sm:mt-16 md:gap-4">
      <svg
        aria-hidden
        className="pointer-events-none absolute bottom-10 left-[27px] top-10 h-[calc(100%-5rem)] w-1 md:left-1/2 md:-translate-x-1/2"
      >
        <line x1="2" y1="0" x2="2" y2="100%" stroke="#CCE1FE" strokeWidth="4" strokeLinecap="round" />
        <line x1="2" y1="0" x2="2" y2="100%" stroke="#005BD6" strokeWidth="2" className="anim-dash" />
      </svg>

      {steps.map((step, index) => {
        const left = index % 2 === 0;
        return (
          <Reveal
            as="li"
            key={step.title}
            delay={Math.min(index * 0.06, 0.36)}
            className="relative grid grid-cols-[56px_minmax(0,1fr)] gap-4 md:grid-cols-[minmax(0,1fr)_72px_minmax(0,1fr)] md:gap-6"
          >
            <div className="col-start-1 row-start-1 flex justify-center pt-5 md:col-start-2">
              <span className="relative grid size-14 place-items-center">
                <span
                  aria-hidden
                  className="anim-pulse-ring absolute inset-2 rounded-full border border-[#01CFF0]"
                  style={{ animationDelay: `${index * 0.5}s` }}
                />
                <span className="bg-brand-gradient font-number relative grid size-14 place-items-center rounded-full text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(1,42,166,0.7)] ring-4 ring-white">
                  <span className="sr-only">Step </span>
                  {String(index + 1).padStart(2, "0")}
                </span>
              </span>
            </div>

            <div
              className={cn(
                "col-start-2 row-start-1",
                left ? "md:col-start-1" : "md:col-start-3",
              )}
            >
              <article className="glass glass-sheen h-full rounded-3xl p-6 sm:p-7">
                <span className="bg-brand-gradient mb-4 grid size-11 place-items-center rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                  <step.icon className="size-5" aria-hidden />
                </span>
                <h3 className="font-heading text-lg font-bold text-[#0A1838]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#33476E] sm:text-[0.95rem]">{step.body}</p>
              </article>
            </div>
          </Reveal>
        );
      })}
    </ol>
  );
}

export default async function HowItWorksPage() {
  const flags = await getFeatures();

  const unlockNotes = [
    {
      icon: MessagesSquareIcon,
      title: "Accepting a proposal opens a chat.",
      body: "It does not hand over a phone number. Those are two separate decisions, and the second one is always the creator's.",
    },
    {
      icon: LockIcon,
      title: flags.creatorOutreach
        ? "A creator reaching out first opens a chat too."
        : flags.protectedCredits
          ? "A counteroffer keeps your credit locked; accept the new terms and the chat opens."
          : "A chat is never a contact handover.",
      body: flags.autoShare
        ? "Starting a conversation is not a handover. Auto-share deliberately does not apply on that path, whatever the creator's tier or settings."
        : "Starting a conversation is not a handover. Contact is never shared automatically — creators share chosen fields per conversation and can revoke access.",
    },
  ];

  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="how-it-works"
          eyebrow="How it works"
          title="One toll, paid before anyone has your number"
          description={`${
            flags.protectedCredits
              ? "Creefi charges a brand a credit only when a proposal is accepted — by the creator, or by the brand accepting a counter."
              : "Creefi charges a brand a credit to send a proposal."
          } That is the whole business model. There is no commission on the deal you go on to agree, because once contact is shared the platform cannot see it — and should not pretend otherwise.`}
          divider="connector"
        />

        {/* Brand journey */}
        <section className="bg-mist overflow-x-clip py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
              <SectionHeading
                align="left"
                eyebrow="For brands"
                title="If you are a brand"
                lead="From a search to a private chat. The creator's contact reaches you only if they choose to share it."
              />
              <Reveal delay={0.06}>
                <PhotoFrame
                  photo={PHOTOS.howBrandStall}
                  sizes="(min-width: 1024px) 540px, 92vw"
                  className="aspect-[16/10]"
                  chips={[
                    { icon: SearchIcon, label: "Search by tier, niche, city", at: "top-left" },
                    {
                      icon: CoinsIcon,
                      label: flags.protectedCredits ? "Pay only on a yes" : "1 credit per proposal",
                      at: "bottom-right",
                      tone: "navy",
                    },
                  ]}
                />
              </Reveal>
            </div>
            <Timeline steps={brandSteps(flags)} label="Steps for brands" />
          </div>
        </section>

        {/* Ocean band: the channel, and what unlocking is not */}
        <section className="bg-hero band-card relative isolate overflow-hidden py-20 sm:py-28">
          <NetworkBackdrop className="opacity-40" />
          <span className="orb orb-cyan -right-24 top-16 size-[22rem]" aria-hidden />
          <span className="orb orb-blue -left-24 bottom-10 size-[20rem]" style={{ animationDelay: "-6s" }} aria-hidden />

          <div className="relative z-[2] mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:px-8">
            <div className="flex flex-col gap-6">
              <SectionHeading
                tone="dark"
                align="left"
                eyebrow="Chat is not contact"
                title="What unlocking is not"
                lead="The two things people most often confuse, stated plainly."
              />
              <ul className="flex flex-col gap-4">
                {unlockNotes.map((note, index) => (
                  <Reveal as="li" key={note.title} delay={Math.min(index * 0.06, 0.36)}>
                    <div className="glass glass-sheen flex gap-4 rounded-2xl p-5">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF]">
                        <note.icon className="size-5 text-[#009EB7]" aria-hidden />
                      </span>
                      <div className="flex flex-col gap-1.5">
                        <h3 className="font-heading text-base font-semibold text-[#0A1838]">{note.title}</h3>
                        <p className="text-sm leading-relaxed text-[#4A5B7D]">{note.body}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </ul>
            </div>

            <Reveal delay={0.12}>
              <div className="glass rounded-3xl px-3 py-6 sm:p-8">
                <ConnectorScene protectedCredits={flags.protectedCredits} />
              </div>
            </Reveal>
          </div>

        </section>

        {/* Creator journey */}
        <section className="bg-ice overflow-x-clip py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
              <Reveal delay={0.06} className="lg:order-first">
                <PhotoFrame
                  photo={PHOTOS.howCreatorStreet}
                  sizes="(min-width: 1024px) 540px, 92vw"
                  className="aspect-[16/10]"
                  chips={[
                    { icon: LockIcon, label: "Contact stays private", sub: "Until you share it", at: "bottom-left" },
                    { icon: CircleCheckIcon, label: "Free to join and reply", at: "top-right", tone: "navy" },
                  ]}
                />
              </Reveal>
              <SectionHeading
                align="left"
                eyebrow="For creators"
                title="If you are a creator"
                lead="Free to join, free to reply. Brands see your work and your audience, never your number."
              />
            </div>
            <Timeline
              steps={CREATOR_STEPS.map((step) =>
                step.title === "Reply on your terms" && !flags.creatorOutreach
                  ? {
                      ...step,
                      body: flags.protectedCredits
                        ? "Accept, counter with your own terms, or decline. Declining costs you nothing and the brand cannot message you."
                        : "Accept, decline, or ignore. Declining costs you nothing and the brand cannot message you.",
                    }
                  : step,
              )}
              label="Steps for creators"
            />
          </div>
        </section>

        {/* Next steps */}
        <section className="bg-mist pb-8 pt-4 sm:pt-8">
          <div className="mx-auto flex w-full max-w-3xl flex-wrap justify-center gap-3 px-4 sm:px-6 lg:px-8">
            <Link
              href="/directory"
              className={cn("btn-liquid inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold", FOCUS)}
            >
              Browse creators
              <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
            <Link
              href="/pricing"
              className={cn(
                "glass inline-flex h-12 items-center rounded-xl px-6 text-sm font-semibold text-[#003C8E] transition-colors hover:text-[#005BD6]",
                FOCUS,
              )}
            >
              See pricing
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
