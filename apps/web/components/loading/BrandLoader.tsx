import { BrandMark } from "@/components/brand/BrandMark";
import { cn } from "@/lib/utils";

/**
 * The Creefi loader: the mark on its light plate, with the brand's node-and-
 * connector motif orbiting it — two rings turning in opposite directions and a
 * dashed connector running between a brand node and a creator node.
 *
 * Pure CSS animation, so it paints from the server HTML before any JavaScript
 * runs, and every moving part stops under prefers-reduced-motion.
 */
export function BrandLoader({
  label = "Loading",
  tone = "dark",
  className,
}: {
  label?: string;
  tone?: "dark" | "light";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex flex-col items-center justify-center gap-6", className)}
    >
      <div className="relative grid size-40 place-items-center">
        <svg viewBox="0 0 160 160" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <linearGradient id="loader-arc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#01CFF0" />
              <stop offset="1" stopColor="#005BD6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle
            cx="80"
            cy="80"
            r="74"
            fill="none"
            stroke={dark ? "rgba(255,255,255,.12)" : "#E4E8EF"}
            strokeWidth="1"
          />
          <g className="loader-ring">
            <path d="M80 6 A74 74 0 0 1 154 80" fill="none" stroke="url(#loader-arc)" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="154" cy="80" r="4.5" fill="#01CFF0" />
          </g>
          <circle
            cx="80"
            cy="80"
            r="58"
            fill="none"
            stroke={dark ? "rgba(91,232,255,.28)" : "#CCE1FE"}
            strokeWidth="1"
            className="loader-dash"
          />
          <g className="loader-ring-rev">
            <circle cx="22" cy="80" r="3.5" fill={dark ? "#5BA1FF" : "#005BD6"} />
            <circle cx="138" cy="80" r="3" fill={dark ? "#99F0FF" : "#01CFF0"} />
          </g>
        </svg>
        <span className="loader-pulse">
          <BrandMark size={56} plate decorative priority />
        </span>
      </div>

      <div className="flex flex-col items-center gap-2">
        <span
          className={cn(
            "font-wordmark text-lg font-semibold tracking-tight",
            dark ? "text-white" : "text-[#0A1838]",
          )}
        >
          Creefi
        </span>
        <span className={cn("text-sm", dark ? "text-[#C3D2EE]" : "text-[#4A5B7D]")}>
          {label}
          <span aria-hidden>…</span>
        </span>
      </div>
    </div>
  );
}
