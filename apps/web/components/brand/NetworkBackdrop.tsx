import { cn } from "@/lib/utils";

/**
 * Decorative constellation of nodes joined by connector curves — the mark's
 * "two nodes, one channel" idea repeated as a field. CSS-animated only, so it
 * stops under prefers-reduced-motion. Always aria-hidden.
 */
const NODES: [number, number, number][] = [
  [80, 120, 5], [260, 60, 4], [420, 170, 6], [610, 90, 4], [780, 210, 5],
  [960, 110, 4], [1120, 190, 6], [1310, 80, 4], [180, 330, 4], [520, 360, 5],
  [860, 380, 4], [1220, 340, 5],
];
const LINKS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 8], [2, 9], [4, 10], [6, 11], [9, 10],
];

export function NetworkBackdrop({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const stroke = tone === "dark" ? "rgba(153,240,255,0.35)" : "rgba(0,91,214,0.13)";
  const dot = tone === "dark" ? "#5BE8FF" : "#99C4FF";
  return (
    <svg
      aria-hidden
      viewBox="0 0 1400 440"
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    >
      {LINKS.map(([a, b], i) => {
        const [x1, y1] = NODES[a]!;
        const [x2, y2] = NODES[b]!;
        const mx = (x1 + x2) / 2;
        const bend = i % 2 === 0 ? -40 : 40;
        return (
          <path
            key={`${a}-${b}`}
            d={`M${x1},${y1} Q${mx},${(y1 + y2) / 2 + bend} ${x2},${y2}`}
            fill="none"
            stroke={stroke}
            strokeWidth="1.2"
            className="anim-dash"
            style={{ animationDuration: `${3 + (i % 4)}s` }}
          />
        );
      })}
      {NODES.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={dot} opacity={tone === "dark" ? 0.85 : 0.6} />
          {i % 3 === 0 && (
            <circle
              cx={x}
              cy={y}
              r={r}
              fill="none"
              stroke={dot}
              className="anim-pulse-ring"
              style={{ animationDelay: `${i * 0.4}s` }}
            />
          )}
        </g>
      ))}
    </svg>
  );
}
