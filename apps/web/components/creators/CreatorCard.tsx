import Link from "next/link";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  HandshakeIcon,
  MapPinIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import { TierBadge } from "@/components/creefi/TierBadge";
import { categoryLabel } from "@/lib/creatorsData";
import type { PublicCreator } from "@/lib/apiTypes";
import { formatNumber } from "@/lib/utils";

/**
 * A directory listing. Takes the API's PublicCreator, which has no contact
 * fields on it at all — there is nothing here to accidentally render.
 */
export function CreatorCard({ creator }: { creator: PublicCreator }) {
  const initials = creator.displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <article className="glass glass-sheen flex h-full flex-col gap-4 rounded-3xl p-5 transition-[transform,box-shadow] duration-300 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_24px_56px_-24px_rgba(1,42,166,0.42)] motion-safe:hover:-translate-y-1">
      <header className="flex items-start gap-3">
        {/* Node motif: initials on the brand gradient, with a glass highlight. */}
        <span
          aria-hidden
          className="bg-brand-gradient relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-full font-heading text-lg font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_10px_24px_-12px_rgba(1,42,166,0.75)] ring-2 ring-white"
        >
          <span className="absolute left-2.5 top-1.5 h-3 w-7 rounded-full bg-white/25" />
          <span className="relative">{initials}</span>
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="min-w-0">
            <Link
              href={`/creators/${creator.id}`}
              className="block truncate rounded-sm font-heading text-base font-bold text-[#0A1838] transition-colors hover:text-[#005BD6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BD6] focus-visible:ring-offset-2"
            >
              {creator.displayName}
            </Link>
          </h3>

          {creator.city && (
            <p className="flex items-center gap-1 text-xs text-[#33476E]">
              <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">{creator.city}</span>
            </p>
          )}
        </div>

        <TierBadge tier={creator.tier} className="shrink-0" />
      </header>

      <p className="line-clamp-3 text-sm leading-relaxed text-[#33476E]">{creator.bio}</p>

      <ul className="flex flex-wrap gap-1.5" aria-label="Categories and preferences">
        {creator.categories.map((slug) => (
          <li
            key={slug}
            className="inline-flex items-center rounded-full border border-[#CCE1FE] bg-white/75 px-2.5 py-1 text-xs font-medium text-[#003C8E]"
          >
            {categoryLabel(slug)}
          </li>
        ))}
        {creator.barterOpen && (
          <li className="inline-flex items-center gap-1 rounded-full border border-[#99C4FF] bg-[#EAF3FF] px-2.5 py-1 text-xs font-semibold text-[#003C8E]">
            <HandshakeIcon className="size-3.5" aria-hidden />
            Open to barter
          </li>
        )}
        {creator.verifiedBadge && (
          <li className="inline-flex items-center gap-1 rounded-full border border-[#99F0FF] bg-[#EAFCFF] px-2.5 py-1 text-xs font-semibold text-[#005766]">
            <BadgeCheckIcon className="size-3.5" aria-hidden />
            Verified
          </li>
        )}
      </ul>

      <dl className="mt-auto grid grid-cols-2 gap-2 rounded-2xl border border-white/90 bg-white/60 p-3 shadow-[inset_0_1px_0_#fff]">
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wide text-[#33476E]">
            <UsersIcon className="size-3.5 text-[#005BD6]" aria-hidden />
            Followers
          </dt>
          <dd className="font-number text-lg font-bold text-[#0A1838]">
            {formatNumber(creator.followerCount)}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wide text-[#33476E]">
            <TrendingUpIcon className="size-3.5 text-[#005BD6]" aria-hidden />
            Engagement
          </dt>
          <dd className="font-number text-lg font-bold text-[#0A1838]">{creator.engagementRate}%</dd>
        </div>
      </dl>

      <Link
        href={`/creators/${creator.id}`}
        className="btn-liquid inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01CFF0] focus-visible:ring-offset-2"
        aria-label={`View masked profile of ${creator.displayName}`}
      >
        View masked profile
        <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </article>
  );
}
