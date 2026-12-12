import Link from "next/link";
import type { Metadata } from "next";
import {
  BadgePercentIcon,
  KeyRoundIcon,
  LockKeyholeIcon,
  MailIcon,
  ShieldCheckIcon,
  UsersRoundIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { BrandMark } from "@/components/brand/BrandMark";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { CONTACT } from "@/lib/companyInfo";

export const metadata: Metadata = { title: "Reset your password" };

/** Product rules, not metrics — each one is something Creefi enforces. */
const BENEFITS = [
  { icon: UsersRoundIcon, text: "Creators join and reply free" },
  { icon: LockKeyholeIcon, text: "Contact shared only when the creator chooses" },
  { icon: BadgePercentIcon, text: "No commission on your deal" },
];

const RESET_MAILTO = `mailto:${CONTACT.support}?subject=${encodeURIComponent("Password reset request")}`;

/**
 * Self-service reset needs transactional email, which does not exist yet.
 * Support verifies the requester and issues a single-use link from the admin
 * console (Accounts tab), redeemed at /reset-password. Rather than show a form that quietly does
 * nothing, this page routes people to a channel that actually reaches someone.
 */
export default function ForgotPasswordPage() {
  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      {/* -mt/pt equal to the sticky header's height, so the glass header floats over the ocean. */}
      <main
        id="main"
        className="-mt-[76px] flex flex-1 flex-col lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
      >
        <aside
          aria-label="Why Creefi"
          className="bg-hero relative isolate overflow-hidden rounded-b-[2rem] pt-[76px] lg:mb-3 lg:ml-3 lg:mt-[88px] lg:rounded-[2.5rem] lg:pt-0"
        >
          <span className="orb orb-cyan -right-24 -top-24 size-[22rem]" aria-hidden />
          <span
            className="orb orb-blue -bottom-28 -left-24 size-[22rem]"
            style={{ animationDelay: "-6s" }}
            aria-hidden
          />
          <NetworkBackdrop className="opacity-50" />

          <div className="relative z-[2] mx-auto flex h-full w-full max-w-xl flex-col gap-8 px-5 pb-8 pt-5 sm:px-8 lg:justify-center lg:px-12 lg:py-16">
            <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-8">
              <BrandMark size={40} plate decorative className="lg:hidden" />
              <BrandMark size={96} plate decorative priority className="anim-float hidden lg:inline-grid" />
              <div className="flex flex-col gap-3">
                <p className="font-heading text-xl font-bold leading-tight text-[#0A1838] sm:text-2xl lg:text-4xl lg:leading-[1.1] xl:text-[2.6rem]">
                  Locked out? <span className="text-brand-gradient">A person will help.</span>
                </p>
                <p className="hidden text-base leading-relaxed text-[#4A5B7D] lg:block">
                  Password resets are handled by our support team for now, after we check that the
                  request really comes from you.
                </p>
              </div>
            </div>

            <ul className="hidden flex-col gap-3 lg:flex">
              {BENEFITS.map((benefit) => (
                <li
                  key={benefit.text}
                  className="glass flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-[#0A1838]"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EAF3FF]">
                    <benefit.icon className="size-4 text-[#009EB7]" aria-hidden />
                  </span>
                  {benefit.text}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="relative flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:pb-16 lg:pt-[calc(76px+3rem)]">
          <div className="glass liquid-rim w-full max-w-md rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col gap-6">
              <header className="flex flex-col gap-3">
                <span className="bg-brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_10px_24px_-12px_rgba(0,91,214,0.7)]">
                  <KeyRoundIcon className="size-5" aria-hidden />
                </span>
                <h1 className="font-heading text-2xl font-bold leading-tight text-[#0A1838] sm:text-3xl">
                  Reset your password
                </h1>
                <p className="text-sm leading-relaxed text-[#33476E]">
                  We will get you back into your account.
                </p>
              </header>

              <div className="flex gap-3 rounded-2xl border border-[#CCE1FE] bg-[#EAF3FF]/80 p-4">
                <MailIcon className="mt-0.5 size-5 shrink-0 text-[#005BD6]" aria-hidden />
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-heading text-base font-semibold text-[#0A1838]">
                    Email us to reset
                  </h2>
                  <p className="text-sm leading-relaxed text-[#33476E]">
                    Self-service password reset is not switched on yet. Write to{" "}
                    <a
                      href={RESET_MAILTO}
                      className="break-words font-semibold text-[#004EB7] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005BD6]"
                    >
                      {CONTACT.support}
                    </a>{" "}
                    from the address on your account. Once we have verified it is you, we send a
                    one-time link to set a new password, usually within {CONTACT.responseTarget}.
                  </p>
                </div>
              </div>

              <p className="flex gap-2.5 text-xs leading-relaxed text-[#33476E]">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-[#005BD6]" aria-hidden />
                <span>
                  We will never ask for your password over email, and we cannot read your existing
                  one — passwords are stored hashed. If you receive a message asking for it, that
                  message is not from us.
                </span>
              </p>

              <Button
                size="lg"
                asChild
                className="btn-liquid h-12 w-full rounded-xl border-0 text-base font-semibold focus-visible:ring-[3px] focus-visible:ring-[#01CFF0]/70"
              >
                <a href={RESET_MAILTO}>
                  <MailIcon data-icon="inline-start" />
                  Email support
                </a>
              </Button>

              <p className="border-t border-[#CFDFF7]/80 pt-5 text-center text-sm text-[#33476E]">
                Remembered it?{" "}
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center font-semibold text-[#004EB7] underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005BD6]"
                >
                  Back to log in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
