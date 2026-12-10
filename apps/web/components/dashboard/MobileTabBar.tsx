"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { EllipsisIcon, LogOutIcon } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { logoutAction } from "@/app/actions/auth";
import { NAV, isActive, type PortalRole } from "./nav";

function Bar({ role }: { role: PortalRole }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);

  const [menu, general] = NAV[role];
  const primary = menu.items.slice(0, 4);
  const more = [...menu.items.slice(4), ...general.items];
  const moreActive = more.some((item) => isActive(item, pathname, tab));

  const cell =
    "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-2xl text-[0.68rem] font-semibold";

  return (
    <>
      <nav
        aria-label="Portal"
        className="fixed inset-x-3 bottom-3 z-40 flex items-stretch gap-1 rounded-[1.4rem] border border-white/70 bg-white/90 p-1.5 shadow-[0_12px_40px_-12px_rgba(10,24,56,0.35)] backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {primary.map((item) => {
          const active = isActive(item, pathname, tab);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`${cell} ${active ? "text-[var(--fy-deep)]" : "text-[var(--fy-mute)]"}`}
            >
              {active && (
                <motion.span
                  layoutId="fy-tab"
                  className="absolute inset-0 -z-10 rounded-2xl bg-[var(--fy-soft)]"
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <item.icon className="size-5" aria-hidden />
              <span className="max-w-full truncate px-1">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className={`${cell} ${moreActive ? "text-[var(--fy-deep)]" : "text-[var(--fy-mute)]"}`}
        >
          <EllipsisIcon className="size-5" aria-hidden />
          More
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl bg-white pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
            <SheetDescription className="sr-only">Other portal pages</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-1 px-4">
            {more.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item, pathname, tab) ? "page" : undefined}
                className="fy-nav-link"
              >
                <item.icon className="size-[18px]" aria-hidden />
                {item.label}
              </Link>
            ))}
            <form action={logoutAction} className="mt-2 border-t border-[var(--fy-line)] pt-2">
              <button type="submit" className="fy-nav-link w-full text-[#B42318]">
                <LogOutIcon className="size-[18px]" aria-hidden />
                Log out
              </button>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

export function MobileTabBar({ role }: { role: PortalRole }) {
  return (
    <Suspense fallback={null}>
      <Bar role={role} />
    </Suspense>
  );
}
