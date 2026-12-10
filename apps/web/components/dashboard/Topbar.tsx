"use client";

import Link from "next/link";
import { BellIcon, ChevronDownIcon, LogOutIcon, SearchIcon } from "lucide-react";
import { Logo } from "@/components/creefi/Logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logoutAction } from "@/app/actions/auth";
import { ROLE_HOME, ROLE_LABEL, type PortalRole } from "./nav";

export interface AttentionItem {
  id: string;
  title: string;
  detail: string;
  href: string;
}

function initials(name: string) {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "C") + (parts[1]?.[0] ?? "")).toUpperCase();
}

/**
 * The tray lists things that need the user's action now, computed from live
 * data when the portal loads. There is no read/unread store behind it, so it
 * never claims anything is "new" — it says what is waiting.
 */
function AttentionTray({ items }: { items: AttentionItem[] }) {
  const count = items.length;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="relative grid size-11 place-items-center rounded-full border border-[var(--fy-line)] bg-white text-[var(--fy-mute)] transition-colors hover:text-[var(--fy-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fy-ring)]"
        aria-label={count ? `${count} item${count === 1 ? "" : "s"} need your attention` : "Nothing needs your attention"}
      >
        <BellIcon className="size-[18px]" aria-hidden />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-[var(--fy-a)] px-1 font-number text-[0.65rem] font-bold leading-5 text-white ring-2 ring-white">
            {count}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 rounded-2xl p-2">
        <DropdownMenuLabel className="px-2 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#7a8aa8]">
          Needs your attention
        </DropdownMenuLabel>
        {count === 0 ? (
          <p className="px-2 pb-3 pt-1 text-sm text-[var(--fy-mute)]">You are all caught up.</p>
        ) : (
          items.map((item) => (
            <DropdownMenuItem key={item.id} asChild className="rounded-xl p-2.5">
              <Link href={item.href} className="flex flex-col items-start gap-0.5">
                <span className="text-sm font-semibold text-[var(--fy-ink)]">{item.title}</span>
                <span className="text-xs text-[var(--fy-mute)]">{item.detail}</span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar({
  role,
  name,
  email,
  attention,
}: {
  role: PortalRole;
  name: string;
  email: string;
  attention: AttentionItem[];
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--fy-line)] bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div className="lg:hidden">
          <Logo href={ROLE_HOME[role]} size={28} />
        </div>

        <form action="/directory" method="get" role="search" className="relative hidden max-w-md flex-1 md:block">
          <label htmlFor="portal-search" className="sr-only">
            Search creators
          </label>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#7a8aa8]" aria-hidden />
          <input
            id="portal-search"
            name="q"
            type="search"
            placeholder="Search creators by name, niche or city"
            className="h-11 w-full rounded-full border border-[var(--fy-line)] bg-[var(--fy-bg)] pl-10 pr-4 text-sm text-[var(--fy-ink)] placeholder:text-[#7a8aa8] focus:border-[var(--fy-a)] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[var(--fy-soft-2)]"
          />
        </form>

        <div className="ml-auto flex items-center gap-2.5">
          <AttentionTray items={attention} />

          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full border border-[var(--fy-line)] bg-white py-1 pl-1 pr-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fy-ring)]">
              <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-[#012AA6] to-[#01CFF0] text-xs font-bold text-white">
                {initials(name)}
              </span>
              <span className="hidden flex-col items-start leading-tight sm:flex">
                <span className="max-w-[10rem] truncate text-sm font-semibold text-[var(--fy-ink)]">{name}</span>
                <span className="text-[0.7rem] text-[var(--fy-mute)]">{ROLE_LABEL[role]} account</span>
              </span>
              <ChevronDownIcon className="size-4 text-[#7a8aa8]" aria-hidden />
              <span className="sr-only">Account menu</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2">
              <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5">
                <span className="text-sm font-semibold text-[var(--fy-ink)]">{name}</span>
                <span className="truncate text-xs font-normal text-[var(--fy-mute)]">{email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="rounded-xl">
                <Link href={ROLE_HOME[role]}>Overview</Link>
              </DropdownMenuItem>
              {role === "creator" && (
                <DropdownMenuItem asChild className="rounded-xl">
                  <Link href="/creator/profile">Edit profile</Link>
                </DropdownMenuItem>
              )}
              {role === "brand" && (
                <DropdownMenuItem asChild className="rounded-xl">
                  <Link href="/client/credits">Credits & invoices</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild className="rounded-xl">
                <Link href="/">Back to website</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <form action={logoutAction}>
                <DropdownMenuItem asChild className="rounded-xl text-[#B42318] focus:bg-[#FDECEC] focus:text-[#B42318]">
                  <button type="submit" className="w-full">
                    <LogOutIcon className="size-4" aria-hidden />
                    Log out
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
