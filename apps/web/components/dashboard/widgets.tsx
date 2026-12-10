"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "framer-motion";
import { InboxIcon } from "lucide-react";
import { StatusBadge, PROPOSAL_LABELS, PROPOSAL_TONES } from "@/components/creefi/StatusBadge";
import { TierBadge } from "@/components/creefi/TierBadge";
import type { Tier } from "@/lib/creatorsData";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- CountUp */

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const plain = new Intl.NumberFormat("en-IN");

export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  format = "plain",
}: {
  value: number | null;
  decimals?: number;
  suffix?: string;
  format?: "plain" | "compact";
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (value === null || reduce || !inView) return;
    const controls = animate(0, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: setShown });
    return () => controls.stop();
  }, [value, inView, reduce]);

  const render = (n: number) =>
    format === "compact" ? compact.format(n) : decimals ? n.toFixed(decimals) : plain.format(Math.round(n));

  if (value === null) return <span>—</span>;
  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden>
        {render(reduce ? value : shown)}
        {suffix}
      </span>
      <span className="sr-only">
        {render(value)}
        {suffix}
      </span>
    </span>
  );
}

/* ---------------------------------------------------------------- Bars */

export interface BarDatum {
  label: string;
  full: string;
  solid: number;
  hatched: number;
}

/**
 * Two-part columns: solid at the base, hatched above (Fernly's "planned" bars).
 * Every column is a focusable button whose label carries the exact numbers, so
 * the tooltip is never the only way to read a value.
 */
export function Bars({
  data,
  solidLabel,
  hatchedLabel,
}: {
  data: BarDatum[];
  solidLabel: string;
  hatchedLabel: string;
}) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.solid + d.hatched));
  const empty = data.every((d) => d.solid + d.hatched === 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--fy-mute)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="fy-solid size-3 rounded-[4px]" aria-hidden />
          {solidLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="fy-hatch size-3 rounded-[4px]" aria-hidden />
          {hatchedLabel}
        </span>
      </div>

      <div className="relative">
        {empty && (
          <p className="absolute inset-0 z-[1] grid place-items-center text-sm text-[var(--fy-mute)]">
            No activity in the last 7 days yet.
          </p>
        )}
        <div className="flex h-44 items-end gap-2 sm:gap-3" onMouseLeave={() => setActive(null)}>
          {data.map((d, i) => {
            const total = d.solid + d.hatched;
            const h = total === 0 ? 6 : Math.max(10, (total / max) * 100);
            const isActive = active === i;
            return (
              <div key={d.full} className="relative flex h-full flex-1 flex-col items-center justify-end gap-2">
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ duration: 0.15 }}
                      className="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-[var(--fy-ink)] px-3 py-2 text-xs text-white shadow-lg"
                      style={{ bottom: `calc(${h}% + 1.75rem)` }}
                      role="tooltip"
                    >
                      <p className="font-semibold">{d.full}</p>
                      <p className="text-white/80">
                        {d.solid} {solidLabel.toLowerCase()} · {d.hatched} {hatchedLabel.toLowerCase()}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  aria-label={`${d.full}: ${d.solid} ${solidLabel}, ${d.hatched} ${hatchedLabel}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="flex w-full max-w-12 flex-1 flex-col justify-end rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fy-ring)]"
                >
                  <motion.span
                    className={cn(
                      "flex w-full origin-bottom flex-col overflow-hidden rounded-xl transition-opacity",
                      active !== null && !isActive && "opacity-55",
                    )}
                    style={{ height: `${h}%` }}
                    initial={reduce ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.7, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {total === 0 ? (
                      <span className="h-full w-full bg-[var(--fy-soft)]" />
                    ) : (
                      <>
                        <span className="fy-hatch w-full" style={{ flexGrow: d.hatched }} />
                        <span className="fy-solid w-full" style={{ flexGrow: d.solid }} />
                      </>
                    )}
                  </motion.span>
                </button>
                <span className="text-[0.7rem] font-medium text-[var(--fy-mute)]">{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Gauge */

/** Semicircle of segments; the filled run is the share. Null renders as "—". */
export function Gauge({ value, caption, segments = 24 }: { value: number | null; caption: string; segments?: number }) {
  const reduce = useReducedMotion();
  const filled = value === null ? 0 : Math.round(Math.min(1, Math.max(0, value)) * segments);
  const cx = 110;
  const cy = 110;
  const r1 = 74;
  const r2 = 98;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[260px]">
        <svg
          viewBox="0 0 220 124"
          className="w-full"
          role="img"
          aria-label={value === null ? `${caption}: no data yet` : `${caption}: ${Math.round(value * 100)}%`}
        >
          {Array.from({ length: segments }, (_, i) => {
            const a = Math.PI + (Math.PI * (i + 0.5)) / segments;
            const on = i < filled;
            return (
              <motion.line
                key={i}
                x1={cx + r1 * Math.cos(a)}
                y1={cy + r1 * Math.sin(a)}
                x2={cx + r2 * Math.cos(a)}
                y2={cy + r2 * Math.sin(a)}
                strokeWidth={7}
                strokeLinecap="round"
                style={{
                  stroke: on
                    ? `color-mix(in oklab, var(--fy-deep), var(--fy-cyan) ${Math.round((i / segments) * 100)}%)`
                    : "#E4E8EF",
                }}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25, delay: on ? 0.03 * i : 0 }}
              />
            );
          })}
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="font-number text-3xl font-bold tracking-tight text-[var(--fy-ink)]">
            {value === null ? "—" : <CountUp value={Math.round(value * 100)} suffix="%" />}
          </span>
        </div>
      </div>
      <p className="mt-1 text-center text-xs text-[var(--fy-mute)]">{caption}</p>
    </div>
  );
}

/* ---------------------------------------------------------------- Rolling clock */

function Digit({ d }: { d: number }) {
  return (
    <span className="fy-roll" aria-hidden>
      <span style={{ transform: `translateY(-${d}em)` }}>
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="block h-[1em]">
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}

function subscribeSecond(onTick: () => void) {
  const t = window.setInterval(onTick, 1000);
  return () => window.clearInterval(t);
}
/** Floored to the second so repeated reads within one tick are identical. */
const readSecond = () => Math.floor(Date.now() / 1000) * 1000;
const readNoClock = () => null;

/**
 * Live countdown to the nearest response deadline, in rolling digits. Time is
 * read on the client only, so server and client HTML always match.
 */
export function ResponseClock({ target }: { target: string | null }) {
  // A one-second external clock: null on the server and during hydration, so
  // server and client HTML match; then the browser's time, tick by tick.
  const now = useSyncExternalStore(subscribeSecond, readSecond, readNoClock);

  if (!target) {
    return <p className="font-number text-4xl font-semibold tracking-tight text-white/90 sm:text-5xl">--:--:--</p>;
  }
  const left = now === null ? null : Math.max(0, new Date(target).getTime() - now);
  const parts =
    left === null
      ? null
      : [Math.floor(left / 3_600_000), Math.floor((left % 3_600_000) / 60_000), Math.floor((left % 60_000) / 1000)];
  const text = parts ? parts.map((p) => String(p).padStart(2, "0")).join(":") : "--:--:--";

  return (
    <p className="font-number text-4xl font-semibold leading-none tracking-tight sm:text-5xl">
      <span className="sr-only">{parts ? `${parts[0]} hours ${parts[1]} minutes left` : "Calculating"}</span>
      {parts
        ? text.split("").map((ch, i) =>
            ch === ":" ? (
              <span key={i} aria-hidden className="px-0.5 text-white/50">
                :
              </span>
            ) : (
              <Digit key={i} d={Number(ch)} />
            ),
          )
        : <span aria-hidden>{text}</span>}
    </p>
  );
}

/* ---------------------------------------------------------------- Feed with Seg */

export interface FeedRow {
  id: string;
  name: string;
  sub: string;
  status: string;
  date: string;
  href: string;
  tier?: Tier;
}

const FILTERS = [
  { id: "all", label: "All", match: () => true },
  { id: "sent", label: "Awaiting", match: (s: string) => s === "sent" },
  { id: "accepted", label: "Connected", match: (s: string) => s === "accepted" },
  { id: "closed", label: "Closed", match: (s: string) => !["sent", "accepted"].includes(s) },
] as const;

export function Seg<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="fy-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {value === o.id && (
            <motion.span
              layoutId={`seg-${label}`}
              className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm"
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 36 }}
            />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ProposalFeed({ rows, emptyText, limit = 6 }: { rows: FeedRow[]; emptyText: string; limit?: number }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const reduce = useReducedMotion();
  const shown = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter)!;
    return rows.filter((r) => f.match(r.status)).slice(0, limit);
  }, [rows, filter, limit]);

  return (
    <div className="flex flex-col gap-4">
      <div className="isolate">
        <Seg options={FILTERS} value={filter} onChange={setFilter} label="Filter by status" />
      </div>
      <ul className="flex flex-col">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.length === 0 ? (
            <motion.li
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-2 py-10 text-center text-sm text-[var(--fy-mute)]"
            >
              <InboxIcon className="size-5" aria-hidden />
              {emptyText}
            </motion.li>
          ) : (
            shown.map((row) => (
              <motion.li
                key={row.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="border-b border-[var(--fy-line)] last:border-0"
              >
                <Link
                  href={row.href}
                  className="flex items-center gap-3 rounded-xl px-1 py-3 transition-colors hover:bg-[var(--fy-bg)]"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--fy-soft)] text-xs font-bold text-[var(--fy-deep)]">
                    {row.name
                      .split(" ")
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--fy-ink)]">{row.name}</span>
                      {row.tier && <TierBadge tier={row.tier} className="hidden sm:inline-flex" />}
                    </span>
                    <span className="truncate text-xs text-[var(--fy-mute)]">{row.sub}</span>
                  </span>
                  <span className="hidden text-xs text-[var(--fy-mute)] sm:block">{row.date}</span>
                  <StatusBadge tone={PROPOSAL_TONES[row.status] ?? "neutral"}>
                    {PROPOSAL_LABELS[row.status] ?? row.status}
                  </StatusBadge>
                </Link>
              </motion.li>
            ))
          )}
        </AnimatePresence>
      </ul>
    </div>
  );
}
