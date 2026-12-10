import type { CSSProperties } from "react";
import {
  Gamepad2Icon,
  LockKeyholeIcon,
  ShirtIcon,
  StoreIcon,
  UserRoundIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { cn } from "@/lib/utils";

/**
 * Hero art: the Creefi channel as a frosted-glass hub.
 *
 * - Five orbit rings, one per follower tier, on the PRD ramp (light nano → dark mega).
 * - A brief travels from the brand, through the gated hub, to the creator.
 * - Niche bubbles orbit the hub; the hub itself says contact is gated.
 *
 * Decorative only (aria-hidden): every claim it hints at is stated in text nearby.
 * All motion is CSS behind prefers-reduced-motion: no-preference (globals.css, v7).
 */

// viewBox is 600×600; the hub sits at the centre.
const RINGS: { r: number; color: string; opacity: number; width: number; dash?: string; dur: number; rev?: boolean; node: number }[] = [
  { r: 148, color: "#99C4FF", opacity: 0.9, width: 1.5, dur: 38, node: 40 },
  { r: 180, color: "#5BA1FF", opacity: 0.7, width: 1.5, dash: "2 9", dur: 52, rev: true, node: 200 },
  { r: 212, color: "#1E7EFF", opacity: 0.45, width: 1.25, dur: 64, node: 130 },
  { r: 244, color: "#004EB7", opacity: 0.32, width: 1.25, dash: "12 14", dur: 80, rev: true, node: 300 },
  { r: 276, color: "#002B66", opacity: 0.2, width: 1, dash: "2 12", dur: 96, node: 250 },
];

const SATELLITES: { icon: LucideIcon; delay: string }[] = [
  { icon: UtensilsIcon, delay: "0s" },
  { icon: ShirtIcon, delay: "-18s" },
  { icon: Gamepad2Icon, delay: "-36s" },
];

// Brand at upper-left, creator at lower-right: the brief runs between them through the hub.
const BEAM = "M78 150 C 170 150, 214 236, 300 300 S 430 450, 522 450";
const RETURN = "M522 450 C 470 560, 150 560, 78 150";

export function GlassChannel({ variant = "hero", className }: { variant?: "hero" | "compact"; className?: string }) {
  const hero = variant === "hero";
  return (
    <div aria-hidden className={cn("gch", className)}>
      {/* Colour the glass refracts. */}
      <span className="gch-blob left-[18%] top-[16%] size-[46%] bg-[#5BA1FF]/45" style={{ "--dur": "16s" } as CSSProperties} />
      <span className="gch-blob bottom-[14%] right-[12%] size-[40%] bg-[#01CFF0]/40" style={{ "--dur": "19s" } as CSSProperties} />
      <span className="gch-blob left-[38%] top-[44%] size-[24%] bg-[#012AA6]/30" style={{ "--dur": "12s" } as CSSProperties} />

      <svg viewBox="0 0 600 600" className="gch-svg">
        <defs>
          <linearGradient id="gch-beam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#012AA6" />
            <stop offset="0.5" stopColor="#005BD6" />
            <stop offset="1" stopColor="#01CFF0" />
          </linearGradient>
          <filter id="gch-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Tier rings, each carrying one node so the orbit reads. */}
        {RINGS.map((ring) => {
          const rad = (ring.node * Math.PI) / 180;
          const cx = 300 + ring.r * Math.cos(rad);
          const cy = 300 + ring.r * Math.sin(rad);
          return (
            <g
              key={ring.r}
              className="gch-ring"
              data-rev={ring.rev ? "" : undefined}
              style={{ "--dur": `${ring.dur}s` } as CSSProperties}
            >
              <circle
                cx="300"
                cy="300"
                r={ring.r}
                fill="none"
                stroke={ring.color}
                strokeOpacity={ring.opacity}
                strokeWidth={ring.width}
                strokeDasharray={ring.dash}
                strokeLinecap="round"
              />
              <circle cx={cx} cy={cy} r="5.5" fill={ring.color} stroke="#fff" strokeWidth="2" filter="url(#gch-glow)" />
            </g>
          );
        })}

        {/* The brief: a quiet base line with a bright current running brand → hub → creator. */}
        <path d={BEAM} fill="none" stroke="url(#gch-beam)" strokeOpacity="0.22" strokeWidth="2.5" />
        <path
          d={BEAM}
          fill="none"
          stroke="url(#gch-beam)"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="sky-current"
          filter="url(#gch-glow)"
        />
        {/* The way back is dashed: contact returns only on the creator's grant. */}
        <path d={RETURN} fill="none" stroke="#005BD6" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" />
      </svg>

      {/* Niche bubbles orbiting just outside the hub. */}
      {hero &&
        SATELLITES.map(({ icon: Icon, delay }, i) => (
          <div
            key={i}
            className="gch-orbit inset-[14.7%]"
            style={{ "--dur": "54s", "--delay": delay } as CSSProperties}
          >
            <div className="gch-sat">
              <span className="gch-upright glass-soft grid size-11 place-items-center rounded-2xl text-[#005BD6] sm:size-12">
                <Icon className="size-5" />
              </span>
            </div>
          </div>
        ))}

      {/* Brand end. */}
      <div className="absolute left-[13%] top-[25%] -translate-x-1/2 -translate-y-1/2">
        <span className="relative grid size-12 place-items-center rounded-2xl sm:size-14">
          <span className="gch-ping rounded-2xl" />
          <span className="glass-soft grid size-full place-items-center rounded-2xl text-[var(--ink-navy)]">
            <StoreIcon className="size-5 sm:size-6" />
          </span>
        </span>
        {hero && (
          <span className="glass-soft absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--ink-navy)]">
            Brand
          </span>
        )}
      </div>

      {/* Creator end. */}
      <div className="absolute left-[87%] top-[75%] -translate-x-1/2 -translate-y-1/2">
        <span className="relative grid size-12 place-items-center rounded-full sm:size-14">
          <span className="gch-ping rounded-full" style={{ "--delay": "1.3s" } as CSSProperties} />
          <span className="grid size-full place-items-center rounded-full bg-gradient-to-br from-[#005BD6] to-[#01CFF0] text-white shadow-[0_16px_30px_-14px_rgba(1,42,166,0.8)] ring-4 ring-white/70">
            <UserRoundIcon className="size-5 sm:size-6" />
          </span>
        </span>
        {hero && (
          <span className="glass-soft absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--ink-navy)]">
            Creator
          </span>
        )}
      </div>

      {/* The hub: frosted disc, rotating rim light, the mark, and the gate. */}
      <div className="gch-disc">
        <span className="gch-rim" />
        <span className="gch-gloss" />
        <div className="relative flex w-full flex-col items-center gap-[6%]">
          <span className="gch-tile">
            <BrandMark size={64} decorative className="size-[62%]" />
          </span>
          {hero && (
            <span className="glass-soft inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-semibold text-[var(--ink-navy)] sm:text-xs">
              <LockKeyholeIcon className="size-3.5 text-[#005BD6]" />
              Contact gated
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
