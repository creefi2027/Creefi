"use client";

import Link from "next/link";
import { useState } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type MarqueeItem = { href?: string; label: string; meta?: string };

/**
 * Infinite horizontal marquee of link chips. The first copy is the accessible
 * one; the duplicate is aria-hidden with its links out of the tab order.
 * Motion pauses on hover/focus, has a visible pause control (WCAG 2.2.2),
 * and is off for reduced motion (the list then wraps).
 */
export function Marquee({
  items,
  label,
  className,
  speed = 40,
}: {
  items: MarqueeItem[];
  label: string;
  className?: string;
  speed?: number;
}) {
  const [paused, setPaused] = useState(false);
  const chipClass =
    "marquee-chip inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium text-[#0A1838]";
  const inner = (item: MarqueeItem) => (
    <>
      <span className="size-1.5 rounded-full bg-[#01CFF0]" aria-hidden />
      {item.label}
      {item.meta && <span className="font-number text-xs text-[#5B6B8C]">{item.meta}</span>}
    </>
  );
  const render = (hidden: boolean) =>
    items.map((item) => (
      <li key={item.href ?? item.label}>
        {item.href ? (
          <Link
            href={item.href}
            tabIndex={hidden ? -1 : undefined}
            className={cn(chipClass, "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BD6]")}
          >
            {inner(item)}
          </Link>
        ) : (
          <span className={chipClass}>{inner(item)}</span>
        )}
      </li>
    ));

  return (
    <div className={cn("relative flex items-center gap-3", className)}>
      <div
        className="marquee relative flex min-w-0 flex-1 overflow-hidden"
        data-paused={paused ? "true" : undefined}
        style={{ ["--marquee-duration" as string]: `${speed}s` }}
        role="region"
        aria-label={label}
      >
        <ul className="marquee-track flex shrink-0 items-center gap-3 pr-3">{render(false)}</ul>
        <ul className="marquee-track marquee-dup flex shrink-0 items-center gap-3 pr-3" aria-hidden>
          {render(true)}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        aria-label={paused ? `Play the ${label} ticker` : `Pause the ${label} ticker`}
        className="marquee-toggle btn-quiet grid size-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005BD6]"
      >
        {paused ? <PlayIcon className="size-4" aria-hidden /> : <PauseIcon className="size-4" aria-hidden />}
      </button>
    </div>
  );
}
