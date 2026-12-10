import Link from "next/link";
import type { Metadata } from "next";
import {
  BadgeCheckIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
  ScaleIcon,
  ShieldCheckIcon,
  UserXIcon,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { getFeatures } from "@/lib/features";
import { PageHero } from "@/components/brand/PageHero";
import { SectionHeading } from "@/components/brand/SectionHeading";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { Reveal } from "@/components/brand/Reveal";
import { CONTACT } from "@/lib/companyInfo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Trust & safety",
  description:
    "How Creefi protects creator contact details, verifies profiles, limits spam and handles disputes.",
};

const GATED = [
  { label: "Display name, bio, portfolio", visible: true },
  { label: "Tier, follower count, engagement rate", visible: true },
  { label: "Categories, city, barter preference", visible: true },
  { label: "Which platforms they are on", visible: true },
  { label: "Exact @handle", visible: false },
  { label: "Phone number", visible: false },
  { label: "Email address", visible: false },
  { label: "Bank and payout details", visible: false },
];

const PILLARS = [
  {
    icon: LockIcon,
    title: "Contact is gated, not hidden",
    body: "Contact details are excluded from creator queries at the database level, not filtered out before sending. There is no blurred preview and no partial number — for a brand with no grant, there is simply nothing there to reveal.",
  },
  {
    icon: EyeOffIcon,
    title: "Sharing is itemised",
    body: "A creator shares a phone without sharing an email if they want to. It is an explicit list of fields, never a single switch that hands over everything, and access can be revoked afterwards.",
  },
  {
    icon: BadgeCheckIcon,
    title: "Verification is audited",
    body: "The Pro Creator badge follows a KYC check and an engagement-authenticity audit reviewed by GrindX staff. Documents submitted for review are never displayed in the operations console — only how many were provided.",
  },
  {
    icon: UserXIcon,
    title: "Spam has a price and a ceiling",
    body: "Every proposal costs a credit, so volume has a real cost. On top of that, proposal sends are rate-limited per brand — a well-funded brand still cannot flood inboxes.",
  },
  {
    icon: ScaleIcon,
    title: "Disputes freeze funds, not judgement",
    body: "Either party can raise a dispute on an escrow deal. That freezes the money while an operator reviews the chat transcript and proposal history. Every resolution is recorded with the reasoning behind it.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Staff cannot read your contact details",
    body: "Admin access covers verification, the credit ledger, pricing and disputes. It does not include creator phone numbers or emails — the platform's own operators are outside the gate too.",
  },
];

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4F8FF]";
const BTN_SECONDARY = cn(
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#CCE1FE] bg-white/75 px-6 text-sm font-semibold text-[#003C8E] shadow-[inset_0_1px_0_#fff] transition-colors hover:border-[#99C4FF] hover:bg-white hover:text-[#005BD6]",
  FOCUS,
);
const INLINE_LINK =
  "rounded-sm font-semibold text-[#005BD6] underline decoration-[#99C4FF] underline-offset-4 hover:decoration-[#005BD6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#01CFF0]";

export default async function TrustPage() {
  // Keep promises in step with what the platform actually does right now.
  const flags = await getFeatures();
  const pillars = PILLARS.map((pillar) =>
    pillar.title === "Disputes freeze funds, not judgement" && !flags.escrow
      ? {
          ...pillar,
          title: "Disputes get a human, not a script",
          body: "Either party can raise a dispute on a deal. An operator reviews the chat transcript and proposal history, and every resolution is recorded with the reasoning behind it.",
        }
      : pillar,
  );
  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="trust"
          eyebrow="Trust & safety"
          title="A creator's phone number is not a search result"
          description="Most directories sell access to a contact list. Creefi is built the other way round: contact details are held back by default, and the creator is the only party who can release them."
          divider="arc"
        />

        {/* Confidentiality rules */}
        <section className="bg-mist py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="The rules" title="How contact stays with the creator" />

            <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {pillars.map((pillar, index) => (
                <Reveal as="li" key={pillar.title} delay={Math.min(index * 0.06, 0.36)}>
                  <article className="glass glass-sheen flex h-full flex-col gap-4 rounded-3xl p-6 sm:p-7">
                    <div className="flex items-center justify-between">
                      <span className="bg-brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_10px_24px_-12px_rgba(0,91,214,0.7)]">
                        <pillar.icon className="size-5" aria-hidden />
                      </span>
                      <ShieldCheckIcon className="size-16 text-[#EAF3FF]" strokeWidth={1.25} aria-hidden />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-[#0A1838]">{pillar.title}</h3>
                    <p className="text-sm leading-relaxed text-[#33476E]">{pillar.body}</p>
                  </article>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* Ocean band: the masked profile */}
        <section className="bg-hero band-card relative isolate overflow-hidden py-20 sm:py-28">
          <NetworkBackdrop className="opacity-40" />
          <span className="orb orb-cyan -right-24 top-12 size-[22rem]" aria-hidden />
          <span className="orb orb-blue -left-24 bottom-8 size-[20rem]" style={{ animationDelay: "-6s" }} aria-hidden />

          <div className="relative z-[2] mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14 lg:px-8">
            <SectionHeading
              tone="dark"
              align="left"
              eyebrow="Masked profile"
              title="What a brand sees before a grant"
              lead="The masked profile carries everything needed to judge fit, and nothing that reaches the creator directly."
            />

            <Reveal delay={0.08}>
              <div className="glass rounded-3xl p-4 sm:p-6">
                <ul aria-label="Profile fields and whether a brand can see them" className="flex flex-col gap-2">
                  {GATED.map((row) => (
                    <li
                      key={row.label}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3"
                    >
                      <span className="text-sm text-[#0A1838]">{row.label}</span>
                      {row.visible ? (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-xs font-semibold text-[#4A5B7D] ring-1 ring-inset ring-white/20">
                          <EyeIcon className="size-3.5" aria-hidden />
                          Visible
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#01CFF0]/15 px-2.5 py-1 text-xs font-semibold text-[#007B8E] ring-1 ring-inset ring-[#5BE8FF]/40">
                          <LockIcon className="size-3.5" aria-hidden />
                          Gated
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>

        </section>

        {/* Reporting */}
        <section className="bg-ice py-16 sm:py-20">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Get help"
              title="Reporting a problem"
              lead="Harassment, impersonation, fake engagement, or a brand asking you to move off-platform before you are ready — tell us."
            />

            <Reveal delay={0.06}>
              <div className="glass mt-10 flex flex-col gap-5 rounded-3xl p-6 sm:p-8">
                <div className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF] text-[#005BD6] ring-1 ring-inset ring-[#CCE1FE]">
                    <MailIcon className="size-5" aria-hidden />
                  </span>
                  <p className="text-sm leading-relaxed text-[#33476E]">
                    Email{" "}
                    <a href={`mailto:${CONTACT.support}`} className={INLINE_LINK}>
                      {CONTACT.support}
                    </a>{" "}
                    with the creator or brand name and, where relevant, the proposal. We aim to
                    respond within {CONTACT.responseTarget}.
                  </p>
                </div>
                <div className="h-px bg-[#D6E4FA]" aria-hidden />
                <div className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EAF3FF] text-[#005BD6] ring-1 ring-inset ring-[#CCE1FE]">
                    <ShieldCheckIcon className="size-5" aria-hidden />
                  </span>
                  <p className="text-sm leading-relaxed text-[#33476E]">
                    For anything involving your personal data, write to{" "}
                    <a href={`mailto:${CONTACT.privacy}`} className={INLINE_LINK}>
                      {CONTACT.privacy}
                    </a>
                    . Our grievance process is set out in the privacy policy.
                  </p>
                </div>
              </div>
            </Reveal>

            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Link href="/privacy" className={BTN_SECONDARY}>
                Privacy policy
              </Link>
              <Link href="/verification" className={BTN_SECONDARY}>
                Pro Creator badge
              </Link>
              <Link
                href="/contact"
                className={cn("btn-liquid inline-flex h-12 items-center rounded-xl px-6 text-sm font-semibold", FOCUS)}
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
