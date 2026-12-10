import { cn } from "@/lib/utils";

/**
 * Orbit ornament for dark heroes: concentric rings with nodes travelling on
 * them — the mark's "node · connector" idea at scale. Decorative and
 * aria-hidden; rotation stops under prefers-reduced-motion.
 */
export function HeroOrbit({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 600"
      className={cn("pointer-events-none absolute", className)}
      fill="none"
    >
      <defs>
        <radialGradient id="orbit-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#01CFF0" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#01CFF0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="orbit-arc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5BE8FF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#5BE8FF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="300" cy="300" r="120" fill="url(#orbit-core)" />
      <circle cx="300" cy="300" r="140" stroke="rgba(255,255,255,0.14)" />
      <circle cx="300" cy="300" r="210" stroke="rgba(255,255,255,0.1)" strokeDasharray="2 8" />
      <circle cx="300" cy="300" r="285" stroke="rgba(255,255,255,0.07)" />

      <g className="anim-orbit">
        <path d="M300,160 A140,140 0 0 1 440,300" stroke="url(#orbit-arc)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="440" cy="300" r="6" fill="#5BE8FF" />
        <circle cx="160" cy="300" r="4" fill="#ffffff" opacity="0.7" />
      </g>
      <g className="anim-orbit-rev">
        <circle cx="300" cy="90" r="7" fill="#ffffff" />
        <circle cx="300" cy="90" r="14" stroke="#ffffff" strokeOpacity="0.35" />
        <circle cx="450" cy="450" r="5" fill="#5BE8FF" opacity="0.85" />
        <circle cx="120" cy="420" r="4" fill="#99C4FF" />
      </g>
      <g className="anim-orbit" style={{ animationDuration: "120s" }}>
        <circle cx="585" cy="300" r="5" fill="#99C4FF" opacity="0.8" />
        <circle cx="15" cy="300" r="3.5" fill="#5BE8FF" opacity="0.7" />
      </g>
    </svg>
  );
}
