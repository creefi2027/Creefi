import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloudOffIcon,
  EyeOffIcon,
  FilterXIcon,
  LockKeyholeIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Footer } from "@/components/layout/Footer";
import { PageHero } from "@/components/brand/PageHero";
import { Reveal } from "@/components/brand/Reveal";
import { CreatorCard } from "@/components/creators/CreatorCard";
import { DirectoryFilters } from "@/components/creators/DirectoryFilters";
import { CATEGORY_LABELS, TIER_LABELS, type Tier } from "@/lib/creatorsData";
import { ApiError, fetchCreators, type CreatorQuery } from "@/lib/api";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Creator directory",
  description:
    "Browse nano to mega creators by follower tier, category, city and barter preference. Every profile is masked — no contact details, ever.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const one = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BD6] focus-visible:ring-offset-2";

/**
 * Public directory — rendered on the server from the URL.
 *
 * Filter state lives in searchParams, so every view is a real address that can
 * be shared and indexed (PRD 7.1). It also means the creator list never has to
 * cross into the client bundle as data.
 */
export default async function DirectoryPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const searchParams = await searchParamsPromise;
  const page = Number.parseInt(one(searchParams.page) ?? "1", 10);

  const query: CreatorQuery = {
    q: one(searchParams.q),
    tier: one(searchParams.tier),
    category: one(searchParams.category),
    city: one(searchParams.city),
    barterOpen: one(searchParams.barterOpen) === "true",
    verifiedOnly: one(searchParams.verifiedOnly) === "true",
    sort: one(searchParams.sort),
    page: Number.isFinite(page) && page > 0 ? page : 1,
    limit: 12,
  };

  return (
    <div className="bg-mist flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        <PageHero
          art="directory"
          eyebrow="Masked by default"
          title="Creator directory"
          description="Every profile here is masked. Judge fit on tier, engagement, niche, city and barter — without ever seeing a way to reach them off-platform."
        >
          <ul className="flex flex-wrap gap-2 pt-1" aria-label="How the directory works">
            <li className="chip-glass normal-case tracking-normal">
              <EyeOffIcon className="size-3.5" aria-hidden />
              No contact details shown
            </li>
            <li className="chip-glass normal-case tracking-normal">
              <ShieldCheckIcon className="size-3.5" aria-hidden />
              Tiers synced via OAuth
            </li>
            <li className="chip-glass normal-case tracking-normal">
              <LockKeyholeIcon className="size-3.5" aria-hidden />
              Creators choose what to share
            </li>
          </ul>
        </PageHero>

        <div className="relative z-[2] mx-auto grid w-full max-w-7xl gap-8 px-4 pb-16 pt-12 sm:pt-14 sm:px-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:px-8">
          <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
            <Suspense fallback={<FiltersSkeleton />}>
              <DirectoryFilters />
            </Suspense>

            <div className="glass flex items-start gap-3 rounded-2xl p-4">
              <span
                aria-hidden
                className="bg-brand-gradient grid size-8 shrink-0 place-items-center rounded-full text-white"
              >
                <ShieldCheckIcon className="size-4" />
              </span>
              <p className="text-xs leading-relaxed text-[#33476E]">
                No contact details appear anywhere in this directory, for any tier, signed in or not.
              </p>
            </div>
          </aside>

          <section aria-labelledby="results-heading" className="min-w-0">
            <h2 id="results-heading" className="sr-only">
              Search results
            </h2>
            <Suspense fallback={<ResultsSkeleton />}>
              <Results query={query} searchParams={searchParams} />
            </Suspense>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

async function Results({
  query,
  searchParams,
}: {
  query: CreatorQuery;
  searchParams: SearchParams;
}) {
  let data;
  try {
    data = await fetchCreators(query);
  } catch (err) {
    // A directory that cannot reach the API should say so plainly rather than
    // render an empty state, which would read as "no creators exist".
    const message =
      err instanceof ApiError ? err.message : "Could not reach the creator service.";
    return (
      <div role="alert" className="glass flex flex-col items-center gap-5 rounded-3xl px-6 py-14 text-center">
        <StateNode icon={<CloudOffIcon className="size-6" />} />
        <div className="flex max-w-md flex-col gap-1.5">
          <p className="font-heading text-lg font-bold text-[#0A1838]">Directory unavailable</p>
          <p className="text-sm leading-relaxed text-[#33476E]">
            {message} Please try again in a moment.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Link
            href={hrefFor(searchParams)}
            className={cn(
              "btn-liquid inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold",
              FOCUS_RING,
            )}
          >
            <RefreshCwIcon className="size-4" aria-hidden />
            Try again
          </Link>
          <Link
            href="/directory"
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#CCE1FE] bg-white/70 px-5 text-sm font-semibold text-[#003C8E] transition-colors hover:bg-white",
              FOCUS_RING,
            )}
          >
            <FilterXIcon className="size-4" aria-hidden />
            Clear filters
          </Link>
        </div>
      </div>
    );
  }

  const tierLabel = query.tier
    ? (TIER_LABELS as Record<string, string>)[query.tier as Tier] ?? query.tier
    : undefined;

  const chips = [
    tierLabel && { key: "tier", label: tierLabel },
    query.category && { key: "category", label: CATEGORY_LABELS[query.category] ?? query.category },
    query.barterOpen && { key: "barter", label: "Barter" },
    query.verifiedOnly && { key: "verified", label: "Verified" },
    query.q && { key: "q", label: `“${query.q}”` },
  ].filter(Boolean) as Array<{ key: string; label: string }>;

  if (data.creators.length === 0) {
    return (
      <div className="glass flex flex-col items-center gap-5 rounded-3xl px-6 py-16 text-center">
        <StateNode icon={<SearchIcon className="size-6" />} />
        <div className="flex max-w-sm flex-col gap-1.5">
          <p className="font-heading text-lg font-bold text-[#0A1838]">No creators match that yet</p>
          <p className="text-sm leading-relaxed text-[#33476E]">
            Try widening the tier or dropping a filter. The directory grows every week as creators
            connect their accounts.
          </p>
        </div>
        {chips.length > 0 && (
          <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Active filters">
            {chips.map((chip) => (
              <li key={chip.key} className="chip-glass normal-case tracking-normal">
                {chip.label}
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/directory"
          className={cn(
            "btn-liquid inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold",
            FOCUS_RING,
          )}
        >
          <FilterXIcon className="size-4" aria-hidden />
          Clear all filters
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-[#33476E]">
          <UsersIcon className="size-4 text-[#005BD6]" aria-hidden />
          <span className="font-number font-semibold text-[#0A1838]">{data.total}</span>
          {data.total === 1 ? "creator" : "creators"}
        </p>
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Active filters">
            {chips.map((chip) => (
              <li key={chip.key} className="chip-glass normal-case tracking-normal">
                {chip.label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.creators.map((creator, i) => (
          <Reveal key={creator.id} as="li" delay={Math.min(i * 0.05, 0.3)} className="h-full">
            <CreatorCard creator={creator} />
          </Reveal>
        ))}
      </ul>

      {data.totalPages > 1 && (
        <nav
          className="flex flex-wrap items-center justify-center gap-3 pt-4"
          aria-label="Pagination"
        >
          <PageLink searchParams={searchParams} page={data.page - 1} disabled={data.page <= 1}>
            <ChevronLeftIcon className="size-4" aria-hidden />
            Previous
          </PageLink>
          <span className="chip-glass min-h-11 normal-case tracking-normal">
            Page <span className="font-number">{data.page}</span> of{" "}
            <span className="font-number">{data.totalPages}</span>
          </span>
          <PageLink
            searchParams={searchParams}
            page={data.page + 1}
            disabled={data.page >= data.totalPages}
          >
            Next
            <ChevronRightIcon className="size-4" aria-hidden />
          </PageLink>
        </nav>
      )}
    </div>
  );
}

/** Rebuilds the current directory URL from searchParams, with an optional page override. */
function hrefFor(searchParams: SearchParams, page?: number): string {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    const single = Array.isArray(value) ? value[0] : value;
    if (single !== undefined && (page === undefined || key !== "page")) next.set(key, single);
  }
  if (page !== undefined) next.set("page", String(page));
  const qs = next.toString();
  return qs ? `/directory?${qs}` : "/directory";
}

function PageLink({
  searchParams,
  page,
  disabled,
  children,
}: {
  searchParams: SearchParams;
  page: number;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const base = "chip-glass min-h-11 px-4 text-sm normal-case tracking-normal";

  if (disabled) {
    return (
      <span aria-disabled="true" className={cn(base, "cursor-not-allowed opacity-50")}>
        {children}
      </span>
    );
  }

  return (
    <Link
      href={hrefFor(searchParams, page)}
      className={cn(base, "transition-colors hover:bg-white hover:text-[#005BD6]", FOCUS_RING)}
    >
      {children}
    </Link>
  );
}

function StateNode({ icon }: { icon: React.ReactNode }) {
  return (
    <span aria-hidden className="relative grid size-14 place-items-center">
      <span className="anim-pulse-ring absolute inset-0 rounded-full border-2 border-[#5BA1FF]" />
      <span className="bg-brand-gradient relative grid size-14 place-items-center rounded-full text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_12px_28px_-12px_rgba(1,42,166,0.7)]">
        {icon}
      </span>
    </span>
  );
}

function FiltersSkeleton() {
  return (
    <div className="glass flex flex-col gap-4 rounded-3xl p-5" aria-busy="true" aria-label="Loading filters">
      <Skeleton className="h-8 w-40 rounded-full bg-[#CCE1FE]/60" />
      <Skeleton className="h-11 w-full rounded-xl bg-[#CCE1FE]/60" />
      <Skeleton className="h-11 w-full rounded-xl bg-[#CCE1FE]/60" />
      <Skeleton className="h-48 w-full rounded-xl bg-[#CCE1FE]/50" />
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading creators">
      <Skeleton className="glass h-12 w-full rounded-2xl" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass flex h-80 flex-col gap-4 rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <Skeleton className="size-14 rounded-full bg-[#CCE1FE]/70" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-3/4 bg-[#CCE1FE]/70" />
                <Skeleton className="h-3 w-1/2 bg-[#CCE1FE]/60" />
              </div>
            </div>
            <Skeleton className="h-14 w-full bg-[#CCE1FE]/50" />
            <Skeleton className="mt-auto h-16 w-full rounded-2xl bg-[#CCE1FE]/50" />
            <Skeleton className="h-11 w-full rounded-xl bg-[#CCE1FE]/60" />
          </div>
        ))}
      </div>
    </div>
  );
}
