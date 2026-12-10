import { cn } from "@/lib/utils";
import { TIER_LABELS, TIER_RANGES, type Tier } from "@/lib/creatorsData";

/**
 * Tier badge — CLAUDE.md Section 7.
 *
 * The ramp runs light to dark, nano to mega, along the brand blue scale. Tiers
 * are ordered, so the colour has to be ordered too; assigning arbitrary hues
 * per tier would throw away the one thing the badge is meant to communicate.
 *
 * Every pairing below clears 4.5:1 against its own background.
 */
const TIER_STYLES: Record<Tier, string> = {
  nano: "bg-[#EAF3FF] text-[#003C8E] ring-1 ring-inset ring-[#CCE1FE]",
  micro: "bg-[#CCE1FE] text-[#003C8E] ring-1 ring-inset ring-[#99C4FF]",
  mid: "bg-[#99C4FF] text-[#002B66] ring-1 ring-inset ring-[#5BA1FF]",
  macro: "bg-[#0061E5] text-white ring-1 ring-inset ring-[#004EB7]",
  mega: "bg-[#012AA6] text-white ring-1 ring-inset ring-[#001C42]",
};

interface TierBadgeProps {
  tier: Tier;
  showRange?: boolean;
  className?: string;
}

export function TierBadge({ tier, showRange = false, className }: TierBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        TIER_STYLES[tier],
        className,
      )}
    >
      {TIER_LABELS[tier]}
      {showRange && (
        <span className="font-number text-[0.65rem] font-medium opacity-80">
          {TIER_RANGES[tier]}
        </span>
      )}
    </span>
  );
}
