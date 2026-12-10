import Link from "next/link";
import { ArrowUpRightIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { CountUp } from "./widgets";

/** Card with a title row; `action` renders as the round arrow button. */
export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("fy-card flex min-w-0 flex-col gap-4 p-5 sm:p-6", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-[var(--fy-ink)]">{title}</h2>
          {description && <p className="text-xs text-[var(--fy-mute)]">{description}</p>}
        </div>
        {action && (
          <Link
            href={action.href}
            aria-label={action.label}
            className="group grid size-9 shrink-0 place-items-center rounded-full border border-[var(--fy-line)] text-[var(--fy-ink)] transition-colors hover:bg-[var(--fy-soft)]"
          >
            <ArrowUpRightIcon className="fy-arrow size-4" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

/** Stat tile. `hero` is the gradient card that leads each dashboard. */
export function StatCard({
  label,
  value,
  suffix,
  decimals,
  format,
  sub,
  href,
  icon: Icon,
  hero = false,
}: {
  label: string;
  value: number | null;
  suffix?: string;
  decimals?: number;
  format?: "plain" | "compact";
  sub?: React.ReactNode;
  href: string;
  icon: LucideIcon;
  hero?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-h-[156px] flex-col justify-between gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fy-ring)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        hero ? "fy-hero" : "fy-card",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <span
            className={cn(
              "grid size-9 place-items-center rounded-xl",
              hero ? "bg-white/15 text-white" : "bg-[var(--fy-soft)] text-[var(--fy-a)]",
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
          </span>
          <span className={cn("text-sm font-medium", hero ? "text-white/90" : "text-[var(--fy-mute)]")}>{label}</span>
        </span>
        <span
          className={cn(
            "fy-arrow grid size-9 place-items-center rounded-full",
            hero ? "bg-white text-[var(--fy-deep)]" : "border border-[var(--fy-line)] text-[var(--fy-ink)]",
          )}
          aria-hidden
        >
          <ArrowUpRightIcon className="size-4" />
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span
          className={cn(
            "font-number text-[2.4rem] font-semibold leading-none tracking-[-0.03em]",
            hero ? "text-white" : "text-[var(--fy-ink)]",
          )}
        >
          <CountUp value={value} suffix={suffix} decimals={decimals} format={format} />
        </span>
        {sub && <span className={cn("text-xs", hero ? "text-white/80" : "text-[var(--fy-mute)]")}>{sub}</span>}
      </div>
    </Link>
  );
}

export interface PipelineSegment {
  label: string;
  count: number;
  /** "solid" | "hatch" | a CSS colour. */
  fill: string;
}

/** Stacked share bar with a labelled legend, so colour is never the only cue. */
export function Pipeline({ segments }: { segments: PipelineSegment[] }) {
  const total = segments.reduce((sum, s) => sum + s.count, 0);
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const fillClass = (fill: string) => (fill === "solid" ? "fy-solid" : fill === "hatch" ? "fy-hatch" : "");
  const fillStyle = (fill: string) => (fill === "solid" || fill === "hatch" ? undefined : { background: fill });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-3.5 w-full gap-1 overflow-hidden rounded-full bg-[var(--fy-soft)]" aria-hidden>
        {total > 0 &&
          segments
            .filter((s) => s.count > 0)
            .map((s) => (
              <span
                key={s.label}
                className={cn("h-full rounded-full", fillClass(s.fill))}
                style={{ width: `${(s.count / total) * 100}%`, ...fillStyle(s.fill) }}
              />
            ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span className={cn("size-3 shrink-0 rounded-[4px]", fillClass(s.fill))} style={fillStyle(s.fill)} aria-hidden />
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
              <span className="truncate text-xs text-[var(--fy-mute)]">{s.label}</span>
              <span className="font-number text-sm font-semibold text-[var(--fy-ink)]">
                {s.count}
                <span className="ml-1 text-[0.7rem] font-normal text-[var(--fy-mute)]">{pct(s.count)}%</span>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Small people row used for "who you are talking to". */
export function PersonRow({
  name,
  sub,
  href,
  cta,
}: {
  name: string;
  sub: string;
  href: string;
  cta: string;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#012AA6] to-[#01CFF0] text-xs font-bold text-white">
        {name
          .split(" ")
          .map((p) => p[0])
          .slice(0, 2)
          .join("")
          .toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold text-[var(--fy-ink)]">{name}</span>
        <span className="truncate text-xs text-[var(--fy-mute)]">{sub}</span>
      </span>
      <Link
        href={href}
        className="inline-flex h-9 items-center rounded-full border border-[var(--fy-line)] px-3.5 text-xs font-semibold text-[var(--fy-deep)] transition-colors hover:bg-[var(--fy-soft)]"
      >
        {cta}
      </Link>
    </li>
  );
}
