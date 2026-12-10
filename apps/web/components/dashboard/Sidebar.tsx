"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRightIcon, LogOutIcon } from "lucide-react";
import { Logo } from "@/components/creefi/Logo";
import { logoutAction } from "@/app/actions/auth";
import { NAV, ROLE_HOME, isActive, type PortalRole } from "./nav";

const PROMO: Record<PortalRole, { title: string; body: string; href: string; cta: string }> = {
  brand: {
    title: "Find your next creator",
    body: "Search by tier, niche and city. Contact stays with the creator until they share it.",
    href: "/directory",
    cta: "Open directory",
  },
  creator: {
    title: "Get the Pro badge",
    body: "Verified creators are easier for brands to trust with a first brief.",
    href: "/verification",
    cta: "How it works",
  },
  admin: {
    title: "Every action is logged",
    body: "Admin mutations write an audit entry. Creator contact is never visible here.",
    href: "/admin?tab=audit#console",
    cta: "Open audit log",
  },
};

function SidebarNav({ role }: { role: PortalRole }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const reduce = useReducedMotion();

  return (
    <nav aria-label="Portal" className="flex flex-col gap-6">
      {NAV[role].map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3.5 pb-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-[#7a8aa8]">
            {group.label}
          </p>
          {group.items.map((item) => {
            const active = isActive(item, pathname, tab);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="fy-nav-link"
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="fy-pill"
                      className="absolute inset-0 -z-10 rounded-[0.875rem] bg-[var(--fy-soft)]"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    />
                    <motion.span
                      layoutId="fy-rail"
                      className="absolute -left-4 top-2 bottom-2 w-1 rounded-r-full bg-[var(--fy-a)]"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    />
                  </>
                )}
                <item.icon className="relative size-[18px] shrink-0" aria-hidden />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function Sidebar({ role }: { role: PortalRole }) {
  const promo = PROMO[role];
  return (
    <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-[var(--fy-line)] bg-white px-4 pb-5 pt-5 lg:flex">
      <div className="px-2 pb-7">
        <Logo href={ROLE_HOME[role]} size={30} />
      </div>

      {/* Bleeds to the aside edge so the active rail is not clipped by the scroller. */}
      <div className="relative isolate -mx-4 flex-1 overflow-y-auto px-4">
        <Suspense fallback={null}>
          <SidebarNav role={role} />
        </Suspense>
      </div>

      <div className="fy-hero mt-4 flex flex-col gap-2 p-4">
        <p className="text-sm font-semibold">{promo.title}</p>
        <p className="text-xs leading-relaxed text-white/80">{promo.body}</p>
        <Link
          href={promo.href}
          className="group mt-1 inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-[var(--fy-deep)]"
        >
          {promo.cta}
          <ArrowUpRightIcon className="fy-arrow size-3.5" aria-hidden />
        </Link>
      </div>

      <form action={logoutAction} className="mt-3 border-t border-[var(--fy-line)] pt-3">
        <button type="submit" className="fy-nav-link w-full hover:!bg-[#FDECEC] hover:!text-[#B42318]">
          <LogOutIcon className="size-[18px]" aria-hidden />
          Log out
        </button>
      </form>
    </aside>
  );
}
