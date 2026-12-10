"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboardIcon, LogOutIcon, MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/creefi/Logo";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/directory", label: "Find creators" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/trust", label: "Trust & safety" },
];

const HOME_FOR_ROLE: Record<string, string> = {
  brand: "/client/dashboard",
  creator: "/creator/dashboard",
  admin: "/admin",
};

/** Pages that do not open on a dark hero get the solid bar from the top. */
const SOLID_ROUTES = ["/login", "/signup", "/forgot-password"];

export function Navbar({ signedIn = false, role }: { signedIn?: boolean; role?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const overHero = !SOLID_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
  const mode: "hero" | "glass" | "solid" = scrolled ? "glass" : overHero ? "hero" : "solid";
  // v6: every mode is a white pill, so ink is always dark. Kept as a flag so
  // a dark-hero page can opt back in later without re-plumbing the styles.
  const onDark = false;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const dashboard = role ? (HOME_FOR_ROLE[role] ?? "/") : "/";

  return (
    <header
      data-mode={mode}
      className={cn(
        "site-header sticky top-0 z-40 w-full transition-[padding] duration-[400ms] motion-reduce:transition-none",
        "px-2 pt-3 sm:px-3",
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0A1838]"
      >
        Skip to content
      </a>
      <div
        className={cn(
          "site-header-bar mx-auto flex w-full items-center justify-between gap-4",
          "h-16 rounded-2xl px-3 sm:px-5",
          mode === "glass" ? "max-w-6xl" : "max-w-[1360px]",
        )}
      >
        <Logo tone={onDark ? "light" : "dark"} plate={onDark} />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-lg px-3.5 py-2 text-[15px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2",
                  onDark
                    ? "text-white/80 hover:text-white focus-visible:ring-[#5BE8FF]"
                    : "text-[#33476E] hover:text-[var(--ink-navy)] focus-visible:ring-[#005BD6]",
                  active && (onDark ? "text-white" : "text-[var(--ink-navy)]"),
                )}
              >
                {link.label}
                {active && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full",
                      onDark ? "bg-[#5BE8FF]" : "bg-[#005BD6]",
                    )}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <>
              <Link
                href={dashboard}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-colors",
                  onDark ? "text-white hover:bg-white/10" : "text-[#0A1838] hover:bg-[#F5F7FA]",
                )}
              >
                <LayoutDashboardIcon className="size-4" aria-hidden />
                Dashboard
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className={cn(
                    "inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition-colors",
                    onDark
                      ? "border-white/30 text-white hover:bg-white/10"
                      : "border-[#D5DBE5] bg-white text-[#0A1838] hover:bg-[#F5F7FA]",
                  )}
                >
                  <LogOutIcon className="size-4" aria-hidden />
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-10 items-center rounded-lg px-3.5 text-sm font-semibold transition-colors",
                  onDark ? "text-white hover:bg-white/10" : "text-[#0A1838] hover:bg-[#F5F7FA]",
                )}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className={cn(
                  "inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold transition-colors",
                  onDark
                    ? "bg-white text-[#012AA6] hover:bg-[#EAF3FF]"
                    : "btn-navy",
                )}
              >
                Join free
              </Link>
            </>
          )}
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="md:hidden">
            <button
              type="button"
              aria-label="Open menu"
              className={cn(
                "grid size-11 cursor-pointer place-items-center rounded-xl border transition-colors",
                onDark ? "border-white/30 text-white hover:bg-white/10" : "border-[#D5DBE5] bg-white text-[#0A1838]",
              )}
            >
              <MenuIcon className="size-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[86vw] max-w-sm border-l border-[#E4E8EF] bg-white">
            <SheetHeader>
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Logo />
            </SheetHeader>

            <nav className="flex flex-col gap-1 px-4" aria-label="Mobile">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-3 text-base font-medium transition-colors",
                    isActive(link.href) ? "bg-[#EEF4FF] text-[#012AA6]" : "text-[#33476E] hover:bg-[#F5F7FA]",
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-2 border-t border-border p-4">
              {signedIn ? (
                <>
                  <Button variant="outline" size="lg" asChild className="w-full">
                    <Link href={dashboard} onClick={() => setOpen(false)}>
                      Dashboard
                    </Link>
                  </Button>
                  <form action={logoutAction}>
                    <Button type="submit" size="lg" className="w-full">
                      Log out
                    </Button>
                  </form>
                </>
              ) : (
                <>
                  <Button variant="outline" size="lg" asChild className="w-full">
                    <Link href="/login" onClick={() => setOpen(false)}>
                      Log in
                    </Link>
                  </Button>
                  <Button size="lg" asChild className="btn-liquid w-full border-0">
                    <Link href="/signup" onClick={() => setOpen(false)}>
                      Join free
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
