import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgePercentIcon, LockKeyholeIcon, UsersRoundIcon } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { BrandMark } from "@/components/brand/BrandMark";
import { NetworkBackdrop } from "@/components/brand/NetworkBackdrop";
import { LoginForm } from "@/components/auth/LoginForm";
import { getRole, isSignedIn, HOME_FOR_ROLE } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

/** Product rules, not metrics — each one is something Creefi enforces. */
const BENEFITS = [
  { icon: UsersRoundIcon, text: "Creators join and reply free" },
  { icon: LockKeyholeIcon, text: "Contact shared only when the creator chooses" },
  { icon: BadgePercentIcon, text: "No commission on your deal" },
];

export default async function LoginPage() {
  // Already signed in? Send them where they were going, not back to a form.
  if (await isSignedIn()) {
    const role = await getRole();
    redirect(role ? HOME_FOR_ROLE[role] : "/");
  }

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
                  Welcome back to the{" "}
                  <span className="text-brand-gradient">brand–creator channel</span>
                </p>
                <p className="hidden text-base leading-relaxed text-[#4A5B7D] lg:block">
                  One login for brand and creator accounts. Your proposals, replies and open
                  conversations are where you left them.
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
          <LoginForm />
        </div>
      </main>

      <Footer />
    </div>
  );
}
