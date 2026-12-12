import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRightIcon,
  Building2Icon,
  HandshakeIcon,
  HeartHandshakeIcon,
  LockKeyholeIcon,
  MailIcon,
  MapPinIcon,
  TrendingUpIcon,
  StoreIcon,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { BrandMark } from "@/components/brand/BrandMark";
import { PageHero } from "@/components/brand/PageHero";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { Reveal } from "@/components/brand/Reveal";
import { PHOTOS } from "@/lib/photos";
import { PhotoFrame } from "@/components/brand/PhotoFrame";
import { COMPANY, CONTACT } from "@/lib/companyInfo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Creefi is built by GrindX Technologies Pvt. Ltd. in West Bengal, for Tier-2 and Tier-3 brands and the nano and micro creators the big platforms overlook.",
};

const PRINCIPLES = [
  {
    icon: LockKeyholeIcon,
    title: "The creator decides",
    body: "Contact details belong to the person they identify. Creefi holds them back by default and hands the release decision to the creator, itemised field by field, revocable afterwards. Every other product decision bends to this one.",
  },
  {
    icon: HandshakeIcon,
    title: "Charge before the handshake",
    body: "Revenue is collected when a brand asks to talk, not when a deal closes. Once contact is shared the platform genuinely cannot see what was agreed — charging a percentage of it would mean either surveilling people or guessing.",
  },
  {
    icon: TrendingUpIcon,
    title: "Small creators get surfaced on purpose",
    body: "Nano creators average far better engagement than the top of the market, and lose anyway to raw follower counts. Search ranking carries an explicit tier weight to correct that, and the weights are visible rather than buried.",
  },
  {
    icon: HeartHandshakeIcon,
    title: "Nothing costs a creator anything",
    body: "Joining, listing, replying and declining are free and will stay free. The toll sits entirely on the brand side, at the point a brand asks for a specific creator's attention.",
  },
];

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F8FF]";
const DARK_LINK =
  "rounded-sm font-semibold text-[#0A1838] underline decoration-[#5BE8FF] underline-offset-4 hover:text-[#CCF7FE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5BE8FF]";

export default function AboutPage() {
  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="about"
          eyebrow="About us"
          title="Built in West Bengal, for the brands and creators the big platforms skip"
          description={`${COMPANY.productName} is made by ${COMPANY.legalName}. India's creator economy is large and growing, but the tools serving it are priced for budgets that Tier-2 and Tier-3 businesses do not have — and the creators those businesses can actually afford are the hardest ones to find.`}
          divider="liquid"
        />

        {/* Story */}
        <section className="bg-mist py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Our story" title="Why we built it" />

            <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
            <Reveal>
              <PhotoFrame
                photo={PHOTOS.aboutShopkeeper}
                sizes="(min-width: 1024px) 520px, 92vw"
                className="aspect-[4/3] h-full min-h-[320px] lg:aspect-auto"
                chips={[
                  { icon: MapPinIcon, label: "Tier-2 & Tier-3 India", sub: "The businesses agencies skip", at: "top-left" },
                  { icon: StoreIcon, label: "Local budgets, local creators", at: "bottom-right", tone: "navy" },
                ]}
              />
            </Reveal>
            <Reveal delay={0.06}>
              <div className="glass flex h-full flex-col justify-center gap-5 rounded-3xl p-6 text-base leading-relaxed text-[#33476E] sm:p-10">
                <p>
                  A restaurant in Howrah looking for a food creator with four thousand engaged local
                  followers has two options today: pay an agency retainer priced for a national
                  campaign, or spend weeks sliding into direct messages and hoping for a reply. The
                  creator has the mirror-image problem — a public inbox full of lowball offers, and no
                  way to filter them without handing out a phone number first.
                </p>
                <div aria-hidden className="flex items-center gap-3">
                  <span className="size-2 rounded-full bg-[#005BD6]" />
                  <span className="h-px flex-1 bg-gradient-to-r from-[#005BD6] via-[#99C4FF] to-[#01CFF0]" />
                  <span className="size-2 rounded-full bg-[#01CFF0]" />
                </div>
                <p>
                  Both problems come from the same missing piece: there is no neutral place where a
                  brand can ask a specific creator a specific question, and no way for a creator to
                  evaluate that question before giving anything away. Creefi is that place, and the
                  credit is what makes asking cost something.
                </p>
              </div>
            </Reveal>
            </div>
          </div>
        </section>

        {/* Ocean band: the company */}
        <section className="bg-hero band-card relative isolate overflow-hidden py-20 sm:py-28">
          <NetworkBackdrop className="opacity-45" />
          <span className="orb orb-cyan -right-24 top-10 size-[24rem]" aria-hidden />
          <span className="orb orb-blue -left-24 bottom-6 size-[22rem]" style={{ animationDelay: "-6s" }} aria-hidden />

          <div className="relative z-[2] mx-auto grid w-full max-w-5xl items-center gap-12 px-4 sm:px-6 md:grid-cols-[auto_minmax(0,1fr)] lg:gap-16 lg:px-8">
            <div className="relative mx-auto">
              <span
                aria-hidden
                className="anim-pulse-ring absolute inset-6 rounded-[2rem] border border-[#5BE8FF]/60"
              />
              <BrandMark size={128} plate className="anim-float-slow relative rounded-[2rem]" />
            </div>

            <Reveal delay={0.06}>
              <div className="flex flex-col gap-6">
                <SectionHeading tone="dark" align="left" eyebrow="Who we are" title="The company" />

                <div className="glass flex flex-col gap-5 rounded-3xl p-6 sm:p-7">
                  <div className="flex gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF]">
                      <Building2Icon className="size-5 text-[#009EB7]" aria-hidden />
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <p className="font-heading text-base font-semibold text-[#0A1838]">{COMPANY.legalName}</p>
                      <p className="text-sm text-[#4A5B7D]">Operator of {COMPANY.productName}</p>
                    </div>
                  </div>

                  <div className="h-px bg-[#EAF3FF]" aria-hidden />

                  <div className="flex gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF]">
                      <MapPinIcon className="size-5 text-[#009EB7]" aria-hidden />
                    </span>
                    <div className="flex flex-col gap-0.5 text-sm text-[#4A5B7D]">
                      {COMPANY.addressLines.map((line) => (
                        <span key={line}>{line}</span>
                      ))}
                    </div>
                  </div>

                  <div className="h-px bg-[#EAF3FF]" aria-hidden />

                  <div className="flex gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF]">
                      <MailIcon className="size-5 text-[#009EB7]" aria-hidden />
                    </span>
                    <div className="flex flex-col gap-1.5 text-sm text-[#4A5B7D]">
                      <p>
                        General enquiries:{" "}
                        <a href={`mailto:${CONTACT.general}`} className={DARK_LINK}>
                          {CONTACT.general}
                        </a>
                      </p>
                      <p>
                        Support:{" "}
                        <a href={`mailto:${CONTACT.support}`} className={DARK_LINK}>
                          {CONTACT.support}
                        </a>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

        </section>

        {/* Principles */}
        <section className="bg-ice py-16 sm:py-20">
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Our mission" title="What we hold to" />

            <ul className="mt-12 grid gap-6 md:grid-cols-2">
              {PRINCIPLES.map((principle, index) => (
                <Reveal as="li" key={principle.title} delay={Math.min(index * 0.06, 0.36)}>
                  <article className="glass glass-sheen flex h-full flex-col gap-4 rounded-3xl p-6 sm:p-8">
                    <div className="flex items-center justify-between">
                      <span className="bg-brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_24px_-12px_rgba(0,91,214,0.7)]">
                        <principle.icon className="size-5" aria-hidden />
                      </span>
                      <span className="font-number text-sm font-bold text-[#004EB7]" aria-hidden>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="font-heading text-lg font-bold text-[#0A1838]">{principle.title}</h3>
                    <p className="text-sm leading-relaxed text-[#33476E]">{principle.body}</p>
                  </article>
                </Reveal>
              ))}
            </ul>

            <div className="mt-12 flex flex-wrap justify-center gap-3">
              <Link
                href="/directory"
                className={cn("btn-liquid inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold", FOCUS)}
              >
                Browse creators
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
              <Link
                href="/contact"
                className={cn(
                  "inline-flex h-12 items-center justify-center rounded-xl border border-[#CCE1FE] bg-white/75 px-6 text-sm font-semibold text-[#003C8E] shadow-[inset_0_1px_0_#fff] transition-colors hover:border-[#99C4FF] hover:bg-white hover:text-[#005BD6]",
                  FOCUS,
                )}
              >
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
