import Link from "next/link";
import { Logo } from "@/components/creefi/Logo";
import { ArrowRightIcon } from "lucide-react";
import { HeroOrbit } from "@/components/brand/HeroOrbit";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/directory", label: "Creator directory" },
      { href: "/pricing", label: "Pricing" },
      { href: "/how-it-works", label: "How it works" },
    ],
  },
  {
    title: "For creators",
    links: [
      { href: "/signup?role=creator", label: "Join as a creator" },
      { href: "/trust", label: "Contact control" },
      { href: "/verification", label: "Pro Creator badge" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact us" },
      { href: "/privacy", label: "Privacy & DPDP" },
      { href: "/terms", label: "Terms & conditions" },
      { href: "/disclaimer", label: "Disclaimer" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-footer band-card relative isolate mb-2 mt-auto overflow-hidden text-white sm:mb-3 lg:mb-4">
      <HeroOrbit className="-right-48 -top-48 hidden size-[560px] opacity-50 md:block" />

      <div className="relative z-[2] mx-auto w-full max-w-7xl px-4 pb-10 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <div className="glass-dark-panel mb-16 flex flex-col items-start justify-between gap-6 rounded-3xl p-7 sm:flex-row sm:items-center sm:p-10">
          <div className="flex flex-col gap-2">
            <p className="text-2xl font-semibold tracking-[-0.025em] text-white sm:text-[2rem]">
              Free to create. Pay to connect.
            </p>
            <p className="text-[15px] text-[#BCCBEA]">
              Creators join and reply free. Brands pay only to start a conversation.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/signup?role=creator"
              className="inline-flex h-12 items-center rounded-xl border border-white/30 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Join as a creator
            </Link>
            <Link
              href="/directory"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold text-[#012AA6] transition-colors hover:bg-[#EAF3FF]"
            >
              Find creators <ArrowRightIcon className="size-4" aria-hidden />
            </Link>
          </div>
        </div>

        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="flex flex-col gap-4">
            <Logo tone="light" />
            <p className="max-w-xs text-sm leading-relaxed text-[#9FB2D8]">
              A creator-brand marketplace built on one rule: contact details move only when the
              creator decides they should.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} className="flex flex-col gap-4" aria-label={column.title}>
              <h3 className="text-sm font-semibold text-white">{column.title}</h3>
              <ul className="flex flex-col gap-3">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#9FB2D8] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5BE8FF]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-sm text-[#8EA2CC] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} GrindX Technologies Pvt. Ltd. · West Bengal, India</p>
          <p>A GrindX Labs product · Built for nano and micro creators first</p>
        </div>
      </div>
    </footer>
  );
}
