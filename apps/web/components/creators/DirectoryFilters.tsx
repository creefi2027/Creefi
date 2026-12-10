"use client";

import { useCallback, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheckIcon,
  CheckIcon,
  FilterXIcon,
  HandshakeIcon,
  SearchIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { TierBadge } from "@/components/creefi/TierBadge";
import { CATEGORY_LABELS, TIER_RANGES, type Tier } from "@/lib/creatorsData";
import { cn } from "@/lib/utils";

const TIERS: Tier[] = ["nano", "micro", "mid", "macro", "mega"];

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BD6] focus-visible:ring-offset-2 focus-visible:ring-offset-white";

/**
 * Filters drive the URL, not local state.
 *
 * Every filtered view is therefore a real, shareable, indexable address — which
 * is what the SEO category and city pages in PRD 7.1 need. The list itself is
 * rendered on the server from those params.
 */
export function DirectoryFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(params.get("q") ?? "");

  const current = {
    tier: params.get("tier") ?? "all",
    category: params.get("category") ?? "all",
    barterOpen: params.get("barterOpen") === "true",
    verifiedOnly: params.get("verifiedOnly") === "true",
  };

  const push = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      const next = new URLSearchParams(params.toString());
      mutate(next);
      // Any filter change resets paging — page 3 of the old result set is
      // meaningless against a new one.
      next.delete("page");
      startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
    },
    [params, pathname, router],
  );

  const setParam = (key: string, value: string | null) =>
    push((next) => (value === null ? next.delete(key) : next.set(key, value)));

  const anyActive =
    query.trim().length > 0 ||
    current.tier !== "all" ||
    current.category !== "all" ||
    current.barterOpen ||
    current.verifiedOnly;

  const clearAll = () => {
    setQuery("");
    startTransition(() => router.push(pathname, { scroll: false }));
  };

  return (
    <div
      className={cn(
        "glass flex flex-col gap-6 rounded-3xl p-4 transition-opacity sm:p-5",
        pending && "opacity-70",
      )}
      aria-busy={pending}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-base font-bold text-[#0A1838]">
          <span
            aria-hidden
            className="bg-brand-gradient grid size-8 place-items-center rounded-full text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
          >
            <SlidersHorizontalIcon className="size-4" />
          </span>
          Filter creators
        </h2>
        <p aria-live="polite" className="text-xs font-medium text-[#33476E]">
          {pending ? "Updating results…" : ""}
        </p>
      </div>

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setParam("q", query.trim() || null);
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor="directory-search" className="text-sm font-semibold text-[#0A1838]">
          Search creators by name, bio or city
        </label>
        <div className="flex min-h-11 items-center gap-2 rounded-xl border border-[#CCE1FE] bg-white/85 px-3 shadow-[inset_0_1px_2px_rgba(1,42,166,0.06)] transition-shadow focus-within:border-[#005BD6] focus-within:ring-2 focus-within:ring-[#005BD6]/40">
          <SearchIcon className="size-5 shrink-0 text-[#33476E]" aria-hidden />
          <input
            id="directory-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, niche, city…"
            className="h-11 w-full min-w-0 bg-transparent text-base text-[#0A1838] outline-none placeholder:text-muted-foreground sm:text-sm"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className={cn(
              "btn-liquid inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold",
              FOCUS_RING,
            )}
          >
            <SearchIcon className="size-4" aria-hidden />
            Search
          </button>
          {anyActive && (
            <button
              type="button"
              onClick={clearAll}
              className={cn(
                "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#CCE1FE] bg-white/70 px-4 text-sm font-semibold text-[#003C8E] transition-colors hover:bg-white",
                FOCUS_RING,
              )}
            >
              <FilterXIcon className="size-4" aria-hidden />
              Clear
            </button>
          )}
        </div>
      </form>

      <FilterGroup
        id="filter-tier"
        title="Follower tier"
        description="Bands are derived from OAuth, not self-reported."
      >
        <div className="flex flex-col gap-1.5">
          <FilterRow active={current.tier === "all"} onClick={() => setParam("tier", null)}>
            <span className="text-sm font-medium text-[#0A1838]">All tiers</span>
          </FilterRow>
          {TIERS.map((tier) => (
            <FilterRow
              key={tier}
              active={current.tier === tier}
              onClick={() => setParam("tier", current.tier === tier ? null : tier)}
            >
              <TierBadge tier={tier} />
              <span className="font-number text-xs text-[#33476E]">{TIER_RANGES[tier]}</span>
            </FilterRow>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup id="filter-category" title="Category">
        <div className="flex flex-wrap gap-1.5">
          <CategoryChip active={current.category === "all"} onClick={() => setParam("category", null)}>
            All
          </CategoryChip>
          {Object.entries(CATEGORY_LABELS).map(([slug, label]) => (
            <CategoryChip
              key={slug}
              active={current.category === slug}
              onClick={() => setParam("category", current.category === slug ? null : slug)}
            >
              {label}
            </CategoryChip>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup id="filter-preferences" title="Preferences">
        <div className="flex flex-col divide-y divide-[#D6E4FA]/80 rounded-2xl border border-white/90 bg-white/55">
          <PreferenceRow
            id="barter-only"
            icon={<HandshakeIcon className="size-4" />}
            label="Open to barter"
            checked={current.barterOpen}
            onCheckedChange={(on) => setParam("barterOpen", on ? "true" : null)}
          />
          <PreferenceRow
            id="verified-only"
            icon={<BadgeCheckIcon className="size-4" />}
            label="Pro Creator verified"
            checked={current.verifiedOnly}
            onCheckedChange={(on) => setParam("verifiedOnly", on ? "true" : null)}
          />
        </div>
      </FilterGroup>
    </div>
  );
}

function FilterGroup({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      className="flex flex-col gap-3 border-t border-[#D6E4FA]/80 pt-5"
    >
      <div className="flex flex-col gap-0.5">
        <h3 id={`${id}-title`} className="font-heading text-sm font-bold text-[#0A1838]">
          {title}
        </h3>
        {description && (
          <p id={`${id}-desc`} className="text-xs leading-relaxed text-[#33476E]">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function FilterRow({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors",
        FOCUS_RING,
        active
          ? "border-[#5BA1FF] bg-white/95 shadow-[inset_0_1px_0_#fff,0_6px_18px_-10px_rgba(0,91,214,0.55)]"
          : "border-transparent hover:border-[#CCE1FE] hover:bg-white/60",
      )}
    >
      <span className="flex flex-1 items-center justify-between gap-2">{children}</span>
      {/* Selection is shown by a tick as well as the border, never colour alone. */}
      <span
        aria-hidden
        className={cn(
          "grid size-5 shrink-0 place-items-center rounded-full",
          active ? "bg-[#005BD6] text-white" : "border border-[#CCE1FE] bg-white/60",
        )}
      >
        {active && <CheckIcon className="size-3.5" />}
      </span>
    </button>
  );
}

function CategoryChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
        FOCUS_RING,
        active
          ? "border-[#005BD6] bg-[#005BD6] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_-8px_rgba(0,91,214,0.7)]"
          : "border-[#CCE1FE] bg-white/70 text-[#003C8E] hover:border-[#99C4FF] hover:bg-white",
      )}
    >
      {active && <CheckIcon className="size-3.5" aria-hidden />}
      {children}
    </button>
  );
}

function PreferenceRow({
  id,
  icon,
  label,
  checked,
  onCheckedChange,
}: {
  id: string;
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onCheckedChange: (on: boolean) => void;
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 px-3">
      <label
        htmlFor={id}
        className="flex flex-1 cursor-pointer items-center gap-2 py-2 text-sm font-medium text-[#0A1838]"
      >
        <span className="text-[#005BD6]" aria-hidden>
          {icon}
        </span>
        {label}
      </label>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="focus-visible:ring-2 focus-visible:ring-[#005BD6] focus-visible:ring-offset-2"
      />
    </div>
  );
}
