import Link from "next/link";
import type { Metadata } from "next";
import { BadgeCheckIcon, FileCheckIcon, LockIcon, SearchCheckIcon, TrendingUpIcon } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/brand/PageHero";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { Reveal } from "@/components/brand/Reveal";
import { PHOTOS } from "@/lib/photos";
import { PhotoFrame } from "@/components/brand/PhotoFrame";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pro Creator badge",
  description:
    "How Creefi verifies creators: KYC plus an engagement-authenticity audit, reviewed by GrindX staff.",
};

const STEPS = [
  {
    icon: FileCheckIcon,
    title: "Submit your documents",
    body: "A government ID and proof that the connected social accounts are yours. Documents go to the review queue and are never displayed in the operations console — reviewers see how many you sent, not what they contain.",
  },
  {
    icon: SearchCheckIcon,
    title: "We audit your engagement",
    body: "A GrindX reviewer checks whether your engagement pattern looks organic: the ratio to your follower count, how it moves over time, and whether it matches your niche and region.",
  },
  {
    icon: BadgeCheckIcon,
    title: "The badge appears",
    body: "Approved profiles carry the badge in the directory, on the masked profile, and on every proposal a brand receives from you. Rejected applications get a reason, and you can apply again once it is addressed.",
  },
];

const FAQ = [
  {
    q: "Do I need the badge to receive proposals?",
    a: "No. Verification is optional. Unverified creators appear in the directory and receive proposals normally — brands can filter for verified profiles, but most do not.",
  },
  {
    q: "Does the badge change my search ranking?",
    a: "Not directly. Ranking is driven by tier weight, engagement, response time and completed-deal rate. The badge is a trust signal a brand reads, not a multiplier on your position.",
  },
  {
    q: "What happens to my KYC documents?",
    a: "They are stored as references, restricted to the verification review, and never shown in the admin queue or in any API response. They are covered by the retention and erasure terms in the privacy policy.",
  },
  {
    q: "Can a badge be taken away?",
    a: "Yes. If an audit turns out to have been based on inaccurate information — bought followers, for instance — the badge can be withdrawn. Every such decision is recorded in the audit log with the reviewer's reasoning.",
  },
  {
    q: "Does verification reveal my contact details?",
    a: "No. Verification and contact sharing are entirely separate. A verified creator's phone and email stay gated exactly as before, released only by you, per conversation.",
  },
];

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F8FF]";

export default function VerificationPage() {
  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="verification"
          eyebrow="Pro Creator"
          title="Prove your audience is real"
          description="Bought followers are the cheapest way to look bigger than you are, and they make life harder for every creator who did not buy any. The Pro Creator badge is how you show a brand the difference."
          divider="connector"
        />

        {/* Steps: a horizontal connector on wide screens, vertical below */}
        <section className="bg-mist overflow-x-clip py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Three steps" title="How verification works" />

            <ol aria-label="Verification steps" className="relative mt-12 grid gap-6 sm:mt-16 md:grid-cols-3">
              {/* connector line through the node row (md+) */}
              <svg
                aria-hidden
                className="pointer-events-none absolute left-[16.66%] right-[16.66%] top-7 hidden h-1 w-[66.68%] md:block"
              >
                <line x1="0" y1="2" x2="100%" y2="2" stroke="#CCE1FE" strokeWidth="4" strokeLinecap="round" />
                <line x1="0" y1="2" x2="100%" y2="2" stroke="#005BD6" strokeWidth="2" className="anim-dash" />
              </svg>
              {/* connector line down the left edge (mobile) */}
              <svg
                aria-hidden
                className="pointer-events-none absolute bottom-10 left-[27px] top-10 h-[calc(100%-5rem)] w-1 md:hidden"
              >
                <line x1="2" y1="0" x2="2" y2="100%" stroke="#CCE1FE" strokeWidth="4" strokeLinecap="round" />
                <line x1="2" y1="0" x2="2" y2="100%" stroke="#005BD6" strokeWidth="2" className="anim-dash" />
              </svg>

              {STEPS.map((step, index) => (
                <Reveal
                  as="li"
                  key={step.title}
                  delay={Math.min(index * 0.06, 0.36)}
                  className="relative grid grid-cols-[56px_minmax(0,1fr)] gap-4 md:flex md:flex-col md:items-center md:gap-6"
                >
                  <span className="relative grid size-14 place-items-center self-start">
                    <span
                      aria-hidden
                      className="anim-pulse-ring absolute inset-2 rounded-full border border-[#01CFF0]"
                      style={{ animationDelay: `${index * 0.6}s` }}
                    />
                    <span className="bg-brand-gradient font-number relative grid size-14 place-items-center rounded-full text-base font-bold text-white shadow-[0_10px_24px_-10px_rgba(1,42,166,0.7)] ring-4 ring-white">
                      <span className="sr-only">Step </span>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </span>

                  <article className="glass glass-sheen h-full w-full rounded-3xl p-6 sm:p-7">
                    <span className="mb-4 grid size-11 place-items-center rounded-2xl bg-[#EAF3FF] text-[#005BD6] ring-1 ring-inset ring-[#CCE1FE]">
                      <step.icon className="size-5" aria-hidden />
                    </span>
                    <h3 className="font-heading text-lg font-bold text-[#0A1838]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#33476E]">{step.body}</p>
                  </article>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Ocean band: why brands look for it */}
        <section className="bg-hero band-card relative isolate overflow-hidden py-20 sm:py-28">
          <NetworkBackdrop className="opacity-40" />
          <span className="orb orb-cyan -right-24 top-10 size-[22rem]" aria-hidden />
          <span className="orb orb-blue -left-24 bottom-6 size-[20rem]" style={{ animationDelay: "-6s" }} aria-hidden />

          <div className="relative z-[2] mx-auto grid w-full max-w-5xl items-center gap-12 px-4 sm:px-6 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-16 lg:px-8">
            {/* photo, with the node-motif emblem overlapping its corner */}
            <div className="relative mx-auto w-full max-w-[340px] pb-10 pr-8 sm:max-w-[380px]">
            <PhotoFrame
              photo={PHOTOS.verifyRinglight}
              sizes="(min-width: 768px) 360px, 80vw"
              className="aspect-[4/5] border border-white/15"
              imgClassName="scale-[1.02]"
              chips={[{ icon: LockIcon, label: "Documents stay private", sub: "Every review is logged", at: "top-left" }]}
            />
            <div aria-hidden className="absolute -bottom-2 -right-4 grid size-36 place-items-center sm:size-40">
              <span className="anim-pulse-ring absolute inset-8 rounded-full border border-[#5BE8FF]/70" />
              <span
                className="anim-pulse-ring absolute inset-8 rounded-full border border-[#5BE8FF]/50"
                style={{ animationDelay: "1.6s" }}
              />
              <span className="glass anim-float-slow grid size-28 place-items-center rounded-full sm:size-32">
                <span className="bg-brand-gradient grid size-20 place-items-center rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_18px_40px_-16px_rgba(1,207,240,0.7)] sm:size-24">
                  <BadgeCheckIcon className="size-10 text-white sm:size-12" strokeWidth={1.6} />
                </span>
              </span>
            </div>
            </div>

            <Reveal delay={0.06}>
              <div className="flex flex-col gap-6">
                <SectionHeading
                  tone="dark"
                  align="left"
                  eyebrow="For brands"
                  title="Why brands look for it"
                  lead="A brand spending its own money on a nano creator has no way to tell a real audience from a purchased one. The badge is the shortcut."
                />
                <div className="glass flex gap-4 rounded-2xl p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF]">
                    <TrendingUpIcon className="size-5 text-[#009EB7]" aria-hidden />
                  </span>
                  <p className="text-sm leading-relaxed text-[#4A5B7D]">
                    It is also the signal that feeds fraud prevention on our side. Profiles that fail
                    an audit are visible to the operations team, which keeps the directory honest for
                    everyone still in it.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>

        </section>

        {/* FAQ */}
        <section className="bg-ice py-16 sm:py-20">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="FAQ" title="Common questions" />

            <Reveal delay={0.06}>
              <div className="glass mt-10 rounded-3xl px-5 py-2 sm:px-8">
                <Accordion type="single" collapsible>
                  {FAQ.map((item) => (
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
              <Link
                href="/creator/profile"
                className={cn(
                  "btn-liquid inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-semibold",
                  FOCUS,
                )}
              >
                <BadgeCheckIcon className="size-4" aria-hidden />
                Apply from your dashboard
              </Link>
              <Link
                href="/trust"
                className={cn(
                  "inline-flex h-12 items-center justify-center rounded-xl border border-[#CCE1FE] bg-white/75 px-6 text-sm font-semibold text-[#003C8E] shadow-[inset_0_1px_0_#fff] transition-colors hover:border-[#99C4FF] hover:bg-white hover:text-[#005BD6]",
                  FOCUS,
                )}
              >
                Trust &amp; safety
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
