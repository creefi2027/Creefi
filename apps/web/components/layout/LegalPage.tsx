import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { POLICY_LAST_UPDATED } from "@/lib/companyInfo";
import { PageHero } from "@/components/brand/PageHero";

/**
 * Shared shell for policy documents.
 *
 * Long-form legal text needs a narrower measure than the marketing pages —
 * 65–75 characters a line, which `max-w-3xl` at this type size lands on.
 */
export function LegalPage({
  title,
  intro,
  children,
  lastUpdated = POLICY_LAST_UPDATED,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
  lastUpdated?: string;
}) {
  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero eyebrow={`Last updated ${lastUpdated}`} title={title} description={intro} divider="arc" />

        <article className="relative z-[2] mx-auto w-full max-w-3xl px-4 pb-16 pt-12 sm:pt-14 sm:px-6 lg:px-8">
          <div className="glass flex flex-col gap-8 rounded-3xl p-6 leading-relaxed sm:p-10 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#0A1838] [&_p]:text-[#33476E] [&_li]:text-[#33476E]">
            {children}
          </div>

          <nav aria-label="Policies" className="mt-8 flex flex-wrap gap-2 text-sm">
            {[
              { href: "/terms", label: "Terms" },
              { href: "/privacy", label: "Privacy" },
              { href: "/disclaimer", label: "Disclaimer" },
              { href: "/contact", label: "Contact" },
            ].map((link) => (
              <Link key={link.href} href={link.href} className="chip-glass normal-case tracking-normal hover:text-[#005BD6]">
                {link.label}
              </Link>
            ))}
          </nav>
        </article>
      </main>

      <Footer />
    </div>
  );
}

export function Clause({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 border-b border-[#D6E4FA]/70 pb-6 last:border-b-0 last:pb-0">
      <h2 className="font-heading text-lg font-bold text-[#0A1838]">
        <span className="font-number mr-2 inline-grid size-7 place-items-center rounded-lg bg-[#EAF3FF] text-xs text-[#005BD6]">
          {number}
        </span>
        {title}
      </h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-[#33476E]">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2 pl-1">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-[#01CFF0]" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
